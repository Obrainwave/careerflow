<?php

namespace App\Http\Controllers\Api\Author;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Models\WalletTransaction;
use App\Models\AuthorPayment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class WalletController extends Controller
{
    public function summary(Request $request)
    {
        try {
            $author = $request->user()->author;
            $wallet = $author->wallet;

            return response()->json([
                'wallet' => $wallet,
                'payout_threshold' => Setting::get('author_payout_threshold', 50.00),
            ]);
        } catch (\Exception $e) {
            Log::error('Author/WalletController@summary failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load wallet summary'], 500);
        }
    }

    public function transactions(Request $request)
    {
        try {
            $author = $request->user()->author;
            $wallet = $author->wallet;

            if (!$wallet) {
                return response()->json(['data' => []]);
            }

            $transactions = WalletTransaction::where('wallet_id', $wallet->id)
                ->orderBy('created_at', 'desc')
                ->paginate(15);

            return response()->json($transactions);
        } catch (\Exception $e) {
            Log::error('Author/WalletController@transactions failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load transactions'], 500);
        }
    }

    public function paymentHistory(Request $request)
    {
        try {
            $author = $request->user()->author;

            $payments = AuthorPayment::where('author_id', $author->id)
                ->orderBy('created_at', 'desc')
                ->paginate(15);

            return response()->json($payments);
        } catch (\Exception $e) {
            Log::error('Author/WalletController@paymentHistory failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load payment history'], 500);
        }
    }
}
