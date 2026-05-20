<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use App\Models\PaymentGateway;

class CurrencyService
{
    /**
     * Detect user currency based on headers or IP geolocation.
     * Returns 'NGN' for Nigerian users, 'USD' for everyone else.
     */
    public function detectCurrency(Request $request): string
    {
        // 0. Prioritize authenticated user settings preference!
        if ($request->user()) {
            try {
                $userSettings = $request->user()->settings;
                if ($userSettings && in_array(strtoupper($userSettings->currency), ['NGN', 'USD'])) {
                    return strtoupper($userSettings->currency);
                }
            } catch (\Exception $e) {
                // ignore and fallback
            }
        }

        // 1. Allow explicit override via query, headers, or session (very useful for testing/manually switching)
        if ($request->has('currency')) {
            $currency = strtoupper($request->query('currency'));
            if (in_array($currency, ['NGN', 'USD'])) {
                return $currency;
            }
        }

        if ($request->hasHeader('X-Preferred-Currency')) {
            $currency = strtoupper($request->header('X-Preferred-Currency'));
            if (in_array($currency, ['NGN', 'USD'])) {
                return $currency;
            }
        }

        // 2. Check standard Reverse Proxy / Cloudflare Country headers
        $countryHeaders = [
            'CF-IPCountry',
            'X-Country-Code',
            'X-AppEngine-Country',
            'CloudFront-Viewer-Country'
        ];

        foreach ($countryHeaders as $header) {
            if ($request->hasHeader($header)) {
                $countryCode = strtoupper($request->header($header));
                if ($countryCode === 'NG') {
                    return 'NGN';
                }
                // If it is another explicitly identified country, default to USD
                if (!empty($countryCode) && strlen($countryCode) === 2) {
                    return 'USD';
                }
            }
        }

        // 3. Fallback to IP geolocation lookup (cached to avoid hitting rate limits)
        $ip = $this->getClientIp($request);

        // Don't geolocate local/private IPs
        if ($ip && !in_array($ip, ['127.0.0.1', '::1', 'localhost']) && !filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
            try {
                return Cache::remember("ip_currency_{$ip}", 86400, function () use ($ip) {
                    $response = Http::timeout(3)->get("http://ip-api.com/json/{$ip}?fields=status,countryCode");
                    if ($response->successful() && $response->json('status') === 'success') {
                        $country = strtoupper($response->json('countryCode'));
                        return $country === 'NG' ? 'NGN' : 'USD';
                    }
                    return 'NGN'; // Default to NGN if GeoIP API fails
                });
            } catch (\Exception $e) {
                Log::warning("CurrencyService IP lookup failed: " . $e->getMessage());
            }
        }

        // Default to NGN
        return 'NGN';
    }

    /**
     * Helper to get client IP, respect standard proxy headers.
     */
    private function getClientIp(Request $request): ?string
    {
        $ipHeaders = [
            'X-Forwarded-For',
            'X-Real-IP',
            'HTTP_X_FORWARDED_FOR',
            'HTTP_CLIENT_IP',
            'REMOTE_ADDR'
        ];

        foreach ($ipHeaders as $header) {
            if ($request->hasHeader($header)) {
                $ips = explode(',', $request->header($header));
                $ip = trim($ips[0]);
                if (filter_var($ip, FILTER_VALIDATE_IP)) {
                    return $ip;
                }
            }
        }

        return $request->ip();
    }

    /**
     * Resolve the price based on model price columns.
     */
    public function getPriceForModel($model, string $currency): float
    {
        if ($currency === 'USD') {
            return (float) ($model->price_usd ?? $model->price_usd_per_day ?? $model->price ?? 0);
        }
        return (float) ($model->price_ngn ?? $model->price_ngn_per_day ?? $model->price ?? 0);
    }

    /**
     * Get active gateways based on currency.
     */
    public function getGateways(string $currency): array
    {
        try {
            $activeDrivers = PaymentGateway::where('is_active', true)
                ->pluck('driver')
                ->map(fn($d) => strtolower($d))
                ->toArray();
        } catch (\Exception $e) {
            $activeDrivers = ['paystack', 'nowpayments'];
        }

        $allGateways = [];

        if ($currency === 'USD') {
            if (in_array('nowpayments', $activeDrivers)) {
                $allGateways[] = [
                    'identifier' => 'nowpayments',
                    'name' => 'NowPayments (Crypto)',
                    'desc' => 'Pay securely with Bitcoin, Ethereum, USDT, and other cryptocurrencies.'
                ];
            }
        } else {
            if (in_array('paystack', $activeDrivers)) {
                $allGateways[] = [
                    'identifier' => 'paystack',
                    'name' => 'Paystack',
                    'desc' => 'Pay securely via Cards, Bank Transfer, USSD, or Bank App.'
                ];
            }
            if (in_array('flutterwave', $activeDrivers)) {
                $allGateways[] = [
                    'identifier' => 'flutterwave',
                    'name' => 'Flutterwave',
                    'desc' => 'Pay seamlessly with Cards, Mobile Money, or Transfer.'
                ];
            }
            if (in_array('monnify', $activeDrivers)) {
                $allGateways[] = [
                    'identifier' => 'monnify',
                    'name' => 'Monnify',
                    'desc' => 'Pay instantly using Monnify Bank Transfer or Card.'
                ];
            }
        }

        return $allGateways;
    }

    /**
     * Get current NGN to USD exchange rate from public API (cached for 1 hour).
     */
    public function getNairaToUsdRate(): float
    {
        try {
            return Cache::remember('ngn_usd_exchange_rate', 3600, function () {
                $response = Http::timeout(3)->get('https://open.er-api.com/v6/latest/USD');
                if ($response->successful()) {
                    $rate = $response->json('rates.NGN');
                    if ($rate && $rate > 0) {
                        return (float) $rate;
                    }
                }
                return 1500.00;
            });
        } catch (\Exception $e) {
            Log::warning("CurrencyService NGN exchange rate lookup failed, falling back to 1500. Error: " . $e->getMessage());
            return 1500.00;
        }
    }

    /**
     * Convert NGN amount to USD amount.
     */
    public function convertNgnToUsd(float $amount): float
    {
        $rate = $this->getNairaToUsdRate();
        return $amount / $rate;
    }
}
