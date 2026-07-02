<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use App\Models\PaymentGateway;
use App\Models\Setting;

class CurrencyService
{
    /**
     * Detect user currency based on headers or IP geolocation.
     * Returns 'NGN' for Nigerian users, 'USD' for everyone else.
     */
    public function detectCurrency(Request $request): string
    {
        // 0. Unauthenticated public visitors should always see USD
        if (!$request->user()) {
            return 'USD';
        }

        // 1. Authenticated users: Check if they are in Nigeria
        $user = $request->user();
        $isNigeria = false;
        if ($user->location) {
            $parts = explode(',', $user->location);
            $country = trim(end($parts));
            $isNigeria = strcasecmp($country, 'nigeria') === 0;
        }

        try {
            $userSettings = $user->settings;
            if ($userSettings) {
                $prefCurrency = strtoupper($userSettings->currency);
                if ($prefCurrency === 'NGN') {
                    return $isNigeria ? 'NGN' : 'USD';
                }
                if ($prefCurrency === 'USD') {
                    return 'USD';
                }
            }
        } catch (\Exception $e) {
            // fallback
        }

        return $isNigeria ? 'NGN' : 'USD';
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

    const SUPPORTED_CURRENCIES = [
        'USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'ZAR', 'GHS',
        'KES', 'INR', 'BRL', 'CHF', 'SGD', 'MYR', 'AED', 'CNY', 'SAR'
    ];

    /**
     * Convert NGN amount to USD amount.
     */
    public function convertNgnToUsd(float $amount): float
    {
        return $this->convertToUsd($amount, 'NGN');
    }

    /**
     * Get the current NGN to USD exchange rate
     */
    public function getNairaToUsdRate(): float
    {
        $adminRates = Setting::get('exchange_rates');
        if (is_array($adminRates) && isset($adminRates['NGN'])) {
            $rate = $adminRates['NGN'];
            if (is_numeric($rate) && (float)$rate > 0) {
                return (float)$rate;
            }
        }

        try {
            $rates = Cache::remember('usd_exchange_rates', 3600, function () {
                $response = Http::timeout(5)->get('https://open.er-api.com/v6/latest/USD');
                if ($response->successful()) {
                    return $response->json('rates') ?? [];
                }
                return [];
            });

            if (!empty($rates) && isset($rates['NGN']) && $rates['NGN'] > 0) {
                return (float)$rates['NGN'];
            }
        } catch (\Exception $e) {
            // Log warning handled by cache fail or ignore
        }

        return 1500.00; // Hard fallback
    }

    /**
     * Convert any amount from target currency to USD based on settings rates or public API.
     */
    public function convertToUsd(float $amount, string $currency): float
    {
        $currency = strtoupper(trim($currency));
        if ($currency === 'USD') {
            return $amount;
        }

        $adminRates = Setting::get('exchange_rates');
        if (is_array($adminRates) && isset($adminRates[$currency])) {
            $rate = $adminRates[$currency];
            if (is_numeric($rate) && (float)$rate > 0) {
                return $amount / (float)$rate;
            }
        }

        try {
            $rates = Cache::remember('usd_exchange_rates', 3600, function () {
                $response = Http::timeout(5)->get('https://open.er-api.com/v6/latest/USD');
                if ($response->successful()) {
                    return $response->json('rates') ?? [];
                }
                return [];
            });

            if (!empty($rates) && isset($rates[$currency]) && $rates[$currency] > 0) {
                return $amount / (float) $rates[$currency];
            }
        } catch (\Exception $e) {
            Log::warning("CurrencyService exchange rate lookup failed for {$currency}. Error: " . $e->getMessage());
        }

        if ($currency === 'NGN') {
            return $amount / 1500.00;
        }

        return $amount;
    }

    /**
     * Dynamically detect the visitor's local currency based on headers or IP geo-location.
     */
    public function detectVisitorCurrency(Request $request): string
    {
        if ($request->has('currency')) {
            $currency = strtoupper($request->query('currency'));
            if (in_array($currency, self::SUPPORTED_CURRENCIES) || $currency === 'NGN') {
                return $currency;
            }
        }

        if ($request->user('sanctum')) {
            try {
                $user = $request->user('sanctum');
                if ($user->location) {
                    $parts = explode(',', $user->location);
                    $country = strtolower(trim(end($parts)));
                    $countryMap = [
                        'nigeria' => 'NGN', 'united kingdom' => 'GBP', 'uk' => 'GBP',
                        'germany' => 'EUR', 'france' => 'EUR', 'italy' => 'EUR', 'spain' => 'EUR', 'netherlands' => 'EUR',
                        'canada' => 'CAD', 'australia' => 'AUD', 'south africa' => 'ZAR',
                        'ghana' => 'GHS', 'kenya' => 'KES', 'india' => 'INR', 'brazil' => 'BRL',
                        'switzerland' => 'CHF', 'japan' => 'JPY', 'singapore' => 'SGD',
                        'malaysia' => 'MYR', 'united arab emirates' => 'AED', 'uae' => 'AED',
                        'china' => 'CNY', 'saudi arabia' => 'SAR', 'usa' => 'USD', 'united states' => 'USD'
                    ];
                    if (isset($countryMap[$country])) {
                        return $countryMap[$country];
                    }
                }

                $userSettings = $user->settings()->first();
                if ($userSettings && !empty($userSettings->currency)) {
                    return strtoupper($userSettings->currency);
                }
            } catch (\Exception $e) {
                // fallback
            }
        }

        $countryHeaders = [
            'CF-IPCountry',
            'X-Country-Code',
            'X-AppEngine-Country',
            'CloudFront-Viewer-Country'
        ];

        $countryToCurrency = [
            'NG' => 'NGN', 'GB' => 'GBP', 'DE' => 'EUR', 'FR' => 'EUR', 'IT' => 'EUR', 'ES' => 'EUR', 'NL' => 'EUR',
            'CA' => 'CAD', 'AU' => 'AUD', 'ZA' => 'ZAR', 'GH' => 'GHS', 'KE' => 'KES', 'IN' => 'INR',
            'BR' => 'BRL', 'CH' => 'CHF', 'JP' => 'JPY', 'SG' => 'SGD', 'MY' => 'MYR', 'AE' => 'AED',
            'CN' => 'CNY', 'SA' => 'SAR', 'US' => 'USD'
        ];

        foreach ($countryHeaders as $header) {
            if ($request->hasHeader($header)) {
                $countryCode = strtoupper($request->header($header));
                if (isset($countryToCurrency[$countryCode])) {
                    return $countryToCurrency[$countryCode];
                }
            }
        }

        $ip = $this->getClientIp($request);
        if ($ip && !in_array($ip, ['127.0.0.1', '::1', 'localhost']) && filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) !== false) {
            try {
                return Cache::remember("visitor_ip_currency_{$ip}", 86400, function () use ($ip, $countryToCurrency) {
                    $response = Http::timeout(3)->get("http://ip-api.com/json/{$ip}?fields=status,countryCode");
                    if ($response->successful() && $response->json('status') === 'success') {
                        $countryCode = strtoupper($response->json('countryCode'));
                        if (isset($countryToCurrency[$countryCode])) {
                            return $countryToCurrency[$countryCode];
                        }
                    }
                    return 'USD';
                });
            } catch (\Exception $e) {
                // fallback
            }
        }

        return 'USD';
    }
}
