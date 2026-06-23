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
     * Resolve geographical location (City, Country) from an IP address.
     */
    public function resolveIpLocation(string $ip): ?string
    {
        if (!$ip || $ip === '127.0.0.1' || $ip === '::1') {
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
        if (!$ip || $ip === '127.0.0.1' || $ip === '::1') {
            return null;
        }

        // Cache resolved detailed IP locations for 24 hours to stay well within rate limits
        return Cache::remember("ip-details:{$ip}", now()->addDay(), function () use ($ip) {
            try {
                $position = Location::get($ip);

                if ($position) {
                    return [
                        'city' => $position->cityName ?? null,
                        'state' => $position->regionName ?? null,
                        'country' => $position->countryName ?? null,
                    ];
                } else {
                    $response = Http::timeout(3)->get("https://freeipapi.com/api/json/{$ip}");
                    if ($response->successful()) {
                        $geo = $response->json();
                        if (!empty($geo['cityName']) && !empty($geo['countryName'])) {
                            return [
                                'city' => $geo['cityName'],
                                'state' => $geo['regionName'] ?? $geo['cityName'],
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

        // if ($request->header('CF-Connecting-IP')) {
        //     return $request->header('CF-Connecting-IP');
        // }

        // if ($request->header('X-Forwarded-For')) {
        //     return trim(explode(',', $request->header('X-Forwarded-For'))[0]);
        // }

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
