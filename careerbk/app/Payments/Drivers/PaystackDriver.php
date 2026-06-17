<?php

namespace App\Payments\Drivers;

use App\Models\Transaction;
use App\Payments\PaymentGatewayInterface;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class PaystackDriver implements PaymentGatewayInterface
{
    protected $secretKey;
    protected $baseUrl = 'https://api.paystack.co';

    public function __construct(array $config)
    {
        $this->secretKey = $config['secret_key'] ?? null;
    }

    public function initialize(Transaction $transaction): array
    {
        $frontendUrl = config('app.frontend_url', 'https://zuqolab.com');
        $user = $transaction->user;
        $isCandidate = $user && ($user->account === 1 || $user->isUser());
        $path = $isCandidate ? 'candidate' : 'company';
        $callbackUrl = "{$frontendUrl}/{$path}/checkout/success";

        $response = Http::withToken($this->secretKey)
            ->post("{$this->baseUrl}/transaction/initialize", [
                'amount' => $transaction->amount * 100, // Paystack uses kobo/cents
                'email' => $transaction->user->email,
                'reference' => $transaction->reference,
                'callback_url' => $callbackUrl,
                'metadata' => [
                    'transaction_id' => $transaction->id,
                    'company_id' => $transaction->company_id,
                ],
            ]);

        if ($response->successful()) {
            return $response->json('data');
        }

        throw new \Exception("Paystack initialization failed: " . $response->body());
    }

    public function verify(string $reference): bool
    {
        $response = Http::withToken($this->secretKey)
            ->get("{$this->baseUrl}/transaction/verify/{$reference}");

        if ($response->successful() && $response->json('data.status') === 'success') {
            return true;
        }

        return false;
    }

    public function handleWebhook(Request $request): array
    {
        // Implement webhook logic (validation, etc.)
        return $request->all();
    }
}
