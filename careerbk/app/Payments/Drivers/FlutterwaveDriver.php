<?php

namespace App\Payments\Drivers;

use App\Models\Transaction;
use App\Payments\PaymentGatewayInterface;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class FlutterwaveDriver implements PaymentGatewayInterface
{
    protected $secretKey;
    protected $publicKey;
    protected $baseUrl = 'https://api.flutterwave.com/v3';

    public function __construct(array $config)
    {
        $this->secretKey = $config['secret_key'] ?? null;
        $this->publicKey = $config['public_key'] ?? null;
    }

    public function initialize(Transaction $transaction): array
    {
        // Mock fallback if secret_key is not configured or starts with mock_
        if (empty($this->secretKey) || str_starts_with($this->secretKey, 'mock_')) {
            $callbackUrl = route('api.payments.callback', [
                'gateway' => 'flutterwave',
                'status' => 'successful',
                'tx_ref' => $transaction->reference,
                'transaction_id' => 'FLW-MOCK-' . time()
            ]);

            return [
                'authorization_url' => $callbackUrl,
                'reference' => $transaction->reference,
                'is_mock' => true
            ];
        }

        $response = Http::withToken($this->secretKey)
            ->post("{$this->baseUrl}/payments", [
                'tx_ref' => $transaction->reference,
                'amount' => $transaction->amount,
                'currency' => $transaction->currency ?? 'NGN',
                'redirect_url' => route('api.payments.callback', ['gateway' => 'flutterwave']),
                'meta' => [
                    'transaction_id' => $transaction->id,
                    'company_id' => $transaction->company_id,
                ],
                'customer' => [
                    'email' => $transaction->user->email,
                    'name' => $transaction->user->name,
                ],
                'customizations' => [
                    'title' => 'CareerFlow Premium',
                    'description' => 'Payment for Premium Subscription',
                ]
            ]);

        if ($response->successful()) {
            return [
                'authorization_url' => $response->json('data.link'),
                'reference' => $transaction->reference,
            ];
        }

        throw new \Exception("Flutterwave initialization failed: " . $response->body());
    }

    public function verify(string $reference): bool
    {
        // Mock verification
        if (empty($this->secretKey) || str_starts_with($this->secretKey, 'mock_') || str_contains($reference, 'MOCK')) {
            return true;
        }

        $response = Http::withToken($this->secretKey)
            ->get("{$this->baseUrl}/transactions/verify_by_reference", [
                'tx_ref' => $reference
            ]);

        if ($response->successful() && $response->json('data.status') === 'successful') {
            return true;
        }

        return false;
    }

    public function handleWebhook(Request $request): array
    {
        return $request->all();
    }
}
