<?php

namespace App\Payments;

use App\Models\PaymentGateway;
use Exception;

class PaymentManager
{
    /**
     * Resolve the gateway driver instance.
     */
    public static function make(string $driver): PaymentGatewayInterface
    {
        $gateway = PaymentGateway::where('driver', $driver)->where('is_active', true)->first();

        if (!$gateway) {
            throw new Exception("Payment gateway driver [{$driver}] not found or inactive.");
        }

        $config = $gateway->config ?? [];

        switch ($driver) {
            case 'paystack':
                return new Drivers\PaystackDriver($config);
            case 'flutterwave':
                return new Drivers\FlutterwaveDriver($config);
            case 'monnify':
                return new Drivers\MonnifyDriver($config);
            case 'nowpayments':
                return new Drivers\NowPaymentsDriver($config);
            default:
                throw new Exception("Payment driver [{$driver}] is not supported.");
        }
    }
}
