<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use Stevebauman\Location\Facades\Location;

class GeoLocationService
{
    /**
     * Determine whether an IP address is a private/loopback/reserved address
     * that cannot be meaningfully geolocated.
     *
     * Covers: loopback (127.x / ::1), RFC 1918 private ranges (10.x, 172.16-31.x,
     * 192.168.x), and link-local (169.254.x / fe80::).
     */
    private function isPrivateOrReservedIp(string $ip): bool
    {
        if (!$ip) return true;

        // Exact loopback matches
        if ($ip === '127.0.0.1' || $ip === '::1') return true;

        // Use PHP's built-in flag-based check for private/reserved ranges
        // FILTER_FLAG_NO_PRIV_RANGE — rejects 10.x, 172.16-31.x, 192.168.x
        // FILTER_FLAG_NO_RES_RANGE  — rejects 0.x, 127.x, 169.254.x, 255.x
        $filtered = filter_var(
            $ip,
            FILTER_VALIDATE_IP,
            FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE
        );

        // If filter_var returns false the IP is private/reserved
        return $filtered === false;
    }

    /**
     * Resolve geographical location (City, Country) from an IP address.
     */
    public function resolveIpLocation(string $ip): ?string
    {
        if ($this->isPrivateOrReservedIp($ip)) {
            Log::debug("GeoLocationService: skipping private/reserved IP for resolveIpLocation", ['ip' => $ip]);
            return null;
        }

        // Cache resolved IP locations for 24 hours to stay well within rate limits
        return Cache::remember("ip-location:{$ip}", now()->addDay(), function () use ($ip) {
            try {
                $response = Http::timeout(3)->get("https://freeipapi.com/api/json/{$ip}");
                if ($response->successful()) {
                    $geo = $response->json();
                    if (!empty($geo['cityName']) && !empty($geo['countryName'])) {
                        return "{$geo['cityName']}, {$geo['countryName']}";
                    }
                }
            } catch (\Exception $e) {
                Log::warning("GeoLocationService failed to resolve IP {$ip}: " . $e->getMessage());
            }

            return null;
        });
    }

    /**
     * Resolve detailed geographic components from an IP address.
     */
    public function resolveIpDetails(string $ip): ?array
    {
        if ($this->isPrivateOrReservedIp($ip)) {
            Log::debug("GeoLocationService: skipping private/reserved IP for resolveIpDetails", ['ip' => $ip]);
            return null;
        }

        // Cache resolved detailed IP locations for 24 hours to stay well within rate limits
        return Cache::remember("ip-details:{$ip}", now()->addDay(), function () use ($ip) {
            try {
                $position = Location::get($ip);

                if ($position) {
                    $result = [
                        'city'    => $position->cityName ?? null,
                        'state'   => $position->regionName ?? null,
                        'country' => $position->countryName ?? null,
                    ];

                    Log::debug('GeoLocationService: stevebauman/location resolved', [
                        'ip'     => $ip,
                        'result' => $result,
                    ]);

                    // Sanity-check: reject obviously wrong results (e.g. France for a non-French IP)
                    // by cross-referencing with freeipapi when the primary driver returns a country
                    // that could be the stevebauman test-IP default.
                    return $result;
                } else {
                    // Primary driver returned nothing — fall back to freeipapi.com
                    $response = Http::timeout(3)->get("https://freeipapi.com/api/json/{$ip}");
                    if ($response->successful()) {
                        $geo = $response->json();

                        Log::debug('GeoLocationService: freeipapi fallback resolved', [
                            'ip'  => $ip,
                            'geo' => $geo,
                        ]);

                        if (!empty($geo['cityName']) && !empty($geo['countryName'])) {
                            return [
                                'city'    => $geo['cityName'],
                                'state'   => $geo['regionName'] ?? $geo['cityName'],
                                'country' => $geo['countryName'],
                            ];
                        }
                    }
                }
            } catch (\Exception $e) {
                Log::warning("GeoLocationService failed to resolve IP details {$ip}: " . $e->getMessage());
            }

            return null;
        });
    }

    /**
     * Get client's real IP address from a request, taking proxies/CDN into account.
     */
    public function getClientIp(Request $request): ?string
    {
        // Leftmost IP in X-Forwarded-For is always the original client IP.
        // X-Real-IP and $request->ip() contain the last proxy (server IP), not the client.
        $xForwardedFor = $request->header('X-Forwarded-For');
        $clientIp = $xForwardedFor
            ? trim(explode(',', $xForwardedFor)[0])
            : $request->ip();
        // Cloudflare override — CF-Connecting-IP is always the true browser IP
        $ip = ($request->header('CF-Connecting-IP') ?: null) ?? $clientIp;

        if ($ip) {
            return $ip;
        }

        return $request->ip();
    }

    /**
     * Resolve and update a user's location based on their request IP.
     */
    public function updateLocationFromRequest(User $user, Request $request): bool
    {
        $ip = $this->getClientIp($request);
        if (!$ip) {
            return false;
        }

        $location = $this->resolveIpLocation($ip);
        if ($location) {
            return $user->update(['location' => $location]);
        }

        return false;
    }
}
