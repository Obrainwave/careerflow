<?php

namespace App\Payments;

use App\Models\Transaction;
use Illuminate\Http\Request;

interface PaymentGatewayInterface
{
    /**
     * Initialize a transaction and get the payment URL or data.
     */
    public function initialize(Transaction $transaction): array;

    /**
     * Verify a transaction via reference.
     */
    public function verify(string $reference): bool;

    /**
     * Handle webhook data from the gateway.
     */
    public function handleWebhook(Request $request): array;
}
