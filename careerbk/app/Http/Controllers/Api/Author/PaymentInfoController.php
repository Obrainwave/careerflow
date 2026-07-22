<?php

namespace App\Http\Controllers\Api\Author;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class PaymentInfoController extends Controller
{
    public function show(Request $request)
    {
        try {
            $paymentInfo = $request->user()->author->paymentInfo;
            if (!$paymentInfo) {
                return response()->json(['error' => 'Payment info not found'], 404);
            }

            $paymentInfo->banner_visible = !$paymentInfo->is_complete;
            return response()->json($paymentInfo);
        } catch (\Exception $e) {
            Log::error('Author/PaymentInfoController@show failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch payment info'], 500);
        }
    }

    public function update(Request $request)
    {
        try {
            $data = $request->validate([
                'bank_name' => 'nullable|string|max:255',
                'bank_account_number' => 'nullable|string|max:255',
                'bank_account_name' => 'nullable|string|max:255',
                'swift_code' => 'nullable|string|max:255',
                'paypal_email' => 'nullable|email|max:255',
            ]);

            $paymentInfo = $request->user()->author->paymentInfo;
            if (!$paymentInfo) {
                return response()->json(['error' => 'Payment info not found'], 404);
            }

            $paymentInfo->update($data);
            $paymentInfo->markComplete(); // Re-evaluates is_complete

            $paymentInfo->banner_visible = !$paymentInfo->is_complete;
            return response()->json($paymentInfo);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['error' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (\Exception $e) {
            Log::error('Author/PaymentInfoController@update failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to update payment info'], 500);
        }
    }
}
