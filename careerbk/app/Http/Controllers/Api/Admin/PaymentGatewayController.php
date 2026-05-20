<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\PaymentGateway;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class PaymentGatewayController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        try {
            return response()->json(PaymentGateway::all());
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch payment gateways'], 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'driver' => 'required|string|unique:payment_gateways,driver',
                'config' => 'nullable|array',
                'is_active' => 'boolean',
            ]);

            $gateway = PaymentGateway::create($validated);

            return response()->json($gateway, 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to create payment gateway', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, $id)
    {
        try {
            $gateway = PaymentGateway::findOrFail($id);

            $validated = $request->validate([
                'name' => 'sometimes|required|string|max:255',
                'driver' => 'sometimes|required|string|unique:payment_gateways,driver,' . $id,
                'config' => 'nullable|array',
                'is_active' => 'boolean',
            ]);

            $gateway->update($validated);

            return response()->json($gateway);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update payment gateway', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy($id)
    {
        try {
            $gateway = PaymentGateway::findOrFail($id);
            $gateway->delete();

            return response()->json(null, 204);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete payment gateway'], 500);
        }
    }
}
