<?php

namespace App\Payments\Drivers;

use App\Models\Transaction;
use App\Payments\PaymentGatewayInterface;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class NowPaymentsDriver implements PaymentGatewayInterface
{
    protected $apiKey;
    protected $baseUrl = 'https://api.nowpayments.io/v1';

    public function __construct(array $config)
    {
        // NowPayments typically uses a custom API Key
        $this->apiKey = $config['secret_key'] ?? ($config['public_key'] ?? ($config['api_key'] ?? null));
    }

    public function initialize(Transaction $transaction): array
    {
        // Mock fallback if apiKey is missing or mock-based
        if (empty($this->apiKey) || str_starts_with($this->apiKey, 'mock_')) {
            $callbackUrl = route('api.payments.callback', [
                'gateway' => 'nowpayments',
                'status' => 'confirmed',
                'NP_id' => 'NP-MOCK-' . time(),
                'order_id' => $transaction->reference
            ]);

            return [
                'authorization_url' => $callbackUrl,
                'reference' => $transaction->reference,
                'is_mock' => true
            ];
        }

        // Creating a hosted invoice checkout allows users to pay in any coin they choose
        $response = Http::withHeaders([
            'x-api-key' => $this->apiKey,
            'Content-Type' => 'application/json'
        ])->post("{$this->baseUrl}/invoice", [
            'price_amount' => $transaction->amount,
            'price_currency' => $transaction->currency ?? 'USD',
            'order_id' => $transaction->reference,
            'order_description' => 'CareerFlow Premium Plan',
            'ipn_callback_url' => route('api.payments.callback', ['gateway' => 'nowpayments']),
            'success_url' => route('api.payments.callback', ['gateway' => 'nowpayments']),
            'cancel_url' => route('api.payments.callback', ['gateway' => 'nowpayments']),
        ]);

        if ($response->successful()) {
            return [
                'authorization_url' => $response->json('invoice_url'),
                'reference' => $transaction->reference,
                'invoice_id' => $response->json('id')
            ];
        }

        throw new \Exception("NowPayments Invoice Initialization Failed: " . $response->body());
    }

    public function verify(string $reference): bool
    {
        // Mock validation
        if (empty($this->apiKey) || str_starts_with($this->apiKey, 'mock_') || str_contains($reference, 'MOCK')) {
            return true;
        }

        // Search payment history by order_id/reference
        $response = Http::withHeaders([
            'x-api-key' => $this->apiKey
        ])->get("{$this->baseUrl}/payment", [
            'limit' => 10,
            'page' => 0,
            'order_id' => $reference
        ]);

        if ($response->successful()) {
            $payments = $response->json('data') ?? [];
            foreach ($payments as $payment) {
                $status = $payment['payment_status'] ?? '';
                if ($status === 'finished' || $status === 'confirmed') {
                    return true;
                }
            }
        }

        return false;
    }

    public function handleWebhook(Request $request): array
    {
        return $request->all();
    }
}
