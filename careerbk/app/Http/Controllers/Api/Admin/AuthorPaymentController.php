<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Author;
use App\Models\AuthorPayment;
use App\Models\Setting;
use App\Models\WalletTransaction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class AuthorPaymentController extends Controller
{
    public function index(Request $request)
    {
        try {
            $threshold = Setting::get('author_payout_threshold', 50.00);

            $authors = Author::whereNotNull('user_id')
                ->with(['wallet', 'paymentInfo', 'user'])
                ->paginate($request->input('per_page', 20));

            $authors->getCollection()->transform(function ($author) use ($threshold) {
                $author->threshold_reached = $author->wallet && $author->wallet->balance >= $threshold;
                return $author;
            });

            return response()->json($authors);
        } catch (\Exception $e) {
            Log::error('Admin/AuthorPaymentController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load payments'], 500);
        }
    }

    public function store(Request $request, $authorId)
    {
        try {
            $validated = $request->validate([
                'amount' => 'required|numeric|min:0.01',
                'payment_channel' => 'required|in:bank,paypal',
                'reference' => 'nullable|string',
                'note' => 'nullable|string'
            ]);

            $author = Author::with('wallet')->findOrFail($authorId);

            if (!$author->wallet || $author->wallet->balance < $validated['amount']) {
                return response()->json(['error' => 'Insufficient wallet balance.'], 422);
            }

            DB::beginTransaction();

            $payment = AuthorPayment::create([
                'author_id' => $author->id,
                'wallet_id' => $author->wallet->id,
                'amount' => $validated['amount'],
                'payment_channel' => $validated['payment_channel'],
                'reference' => $validated['reference'],
                'note' => $validated['note']
            ]);

            $author->wallet->debit(
                $validated['amount'],
                'manual_payment',
                "Manual payout via {$validated['payment_channel']}",
                $payment->id
            );

            DB::commit();

            return response()->json([
                'message' => 'Payment recorded successfully',
                'data' => $payment
            ], 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['error' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Author not found'], 404);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Admin/AuthorPaymentController@store failed: ' . $e->getMessage());
            return response()->json(['error' => 'Payment recording failed'], 500);
        }
    }

    public function show($authorId)
    {
        try {
            $author = Author::with([
                'payments' => function ($q) {
                    $q->latest();
                }
            ])->findOrFail($authorId);

            $transactions = [];
            if ($author->wallet) {
                $transactions = WalletTransaction::where('wallet_id', $author->wallet->id)
                    ->orderBy('created_at', 'desc')
                    ->paginate(15);
            }

            return response()->json([
                'author' => $author,
                'wallet_transactions' => $transactions
            ]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Author not found'], 404);
        } catch (\Exception $e) {
            Log::error('Admin/AuthorPaymentController@show failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load payment history'], 500);
        }
    }
}
