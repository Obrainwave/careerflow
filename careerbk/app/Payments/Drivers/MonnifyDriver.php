<?php

namespace App\Payments\Drivers;

use App\Models\Transaction;
use App\Payments\PaymentGatewayInterface;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class MonnifyDriver implements PaymentGatewayInterface
{
    protected $apiKey;
    protected $secretKey;
    protected $contractCode;
    protected $baseUrl = 'https://api.monnify.com';

    public function __construct(array $config)
    {
        $this->apiKey = $config['public_key'] ?? ($config['api_key'] ?? null);
        $this->secretKey = $config['secret_key'] ?? null;
        $this->contractCode = $config['merchant_id'] ?? ($config['contract_code'] ?? null);

        // Auto-switch to sandbox if using test credentials
        if (str_starts_with($this->apiKey ?? '', 'MK_TEST_') || str_starts_with($this->secretKey ?? '', 'MK_TEST_')) {
            $this->baseUrl = 'https://sandbox.monnify.com';
        }
    }

    protected function getAccessToken(): string
    {
        $auth = base64_encode($this->apiKey . ':' . $this->secretKey);
        
        $response = Http::withHeaders([
            'Authorization' => "Basic {$auth}"
        ])->post("{$this->baseUrl}/api/v1/auth/login");

        if ($response->successful()) {
            return $response->json('responseBody.accessToken');
        }

        throw new \Exception("Monnify Authentication Failed: " . $response->body());
    }

    public function initialize(Transaction $transaction): array
    {
        // Mock fallback if keys are missing or mock-based
        if (empty($this->secretKey) || str_starts_with($this->secretKey, 'mock_')) {
            $callbackUrl = route('api.payments.callback', [
                'gateway' => 'monnify',
                'status' => 'success',
                'paymentReference' => $transaction->reference,
                'transactionReference' => 'MON-MOCK-' . time()
            ]);

            return [
                'authorization_url' => $callbackUrl,
                'reference' => $transaction->reference,
                'is_mock' => true
            ];
        }

        $token = $this->getAccessToken();
        
        $response = Http::withToken($token)
            ->post("{$this->baseUrl}/api/v1/merchant/transactions/init-transaction", [
                'amount' => $transaction->amount,
                'customerName' => $transaction->user->name,
                'customerEmail' => $transaction->user->email,
                'paymentReference' => $transaction->reference,
                'paymentDescription' => 'CareerFlow Subscription',
                'currencyCode' => $transaction->currency ?? 'NGN',
                'contractCode' => $this->contractCode,
                'redirectUrl' => route('api.payments.callback', ['gateway' => 'monnify']),
                'paymentMethods' => ['CARD', 'ACCOUNT_TRANSFER']
            ]);

        if ($response->successful()) {
            $body = $response->json('responseBody');
            return [
                'authorization_url' => $body['checkoutUrl'] ?? null,
                'reference' => $body['transactionReference'] ?? $transaction->reference,
            ];
        }

        throw new \Exception("Monnify Initialization Failed: " . $response->body());
    }

    public function verify(string $reference): bool
    {
        // Mock validation
        if (empty($this->secretKey) || str_starts_with($this->secretKey, 'mock_') || str_contains($reference, 'MOCK')) {
            return true;
        }

        $token = $this->getAccessToken();
        
        $response = Http::withToken($token)
            ->get("{$this->baseUrl}/api/v1/merchant/transactions/query", [
                'paymentReference' => $reference
            ]);

        if ($response->successful() && $response->json('responseBody.paymentStatus') === 'PAID') {
            return true;
        }

        return false;
    }

    public function handleWebhook(Request $request): array
    {
        return $request->all();
    }
}
