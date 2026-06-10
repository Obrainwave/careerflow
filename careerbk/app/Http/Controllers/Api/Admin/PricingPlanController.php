<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\PricingPlan;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class PricingPlanController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        try {
            $query = PricingPlan::query();

            if ($request->has('plan_type')) {
                $query->where('plan_type', $request->plan_type);
            }

            $plans = $query->with('planFeatures')
                ->orderBy('sort_order')
                ->orderBy('price_ngn')
                ->get();

            return response()->json($plans);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch pricing plans'], 500);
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
                'price' => 'nullable|numeric|min:0',
                'currency' => 'nullable|string|max:10',
                'type' => 'required|in:job_post,promotion,subscription',
                'plan_type' => 'nullable|string|in:subscription,promotion,advert_slot',
                'is_default' => 'boolean',
                'sort_order' => 'integer',
                'price_ngn' => 'required|numeric|min:0',
                'price_usd' => 'required|numeric|min:0',
                'duration_days' => 'required|integer|min:0',
                'description' => 'nullable|string',
                'features' => 'nullable|array',
                'is_active' => 'boolean',
            ]);

            // Set default plan_type if empty
            if (empty($validated['plan_type'])) {
                $validated['plan_type'] = 'subscription';
            }

            // Sync original price column for backwards compatibility
            $validated['price'] = $validated['price_ngn'];
            $validated['currency'] = 'NGN';

            // Ensure only one default plan exists
            if (!empty($validated['is_default']) && $validated['is_default'] && $validated['plan_type'] === 'subscription') {
                PricingPlan::where('plan_type', 'subscription')->update(['is_default' => false]);
            }

            $plan = PricingPlan::create($validated);

            if ($request->has('features') && is_array($request->features)) {
                foreach ($request->features as $key => $value) {
                    $plan->planFeatures()->create([
                        'key' => $key,
                        'value' => $value
                    ]);
                }
            }

            return response()->json($plan, 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to create pricing plan', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, $id)
    {
        try {
            $plan = PricingPlan::findOrFail($id);

            $validated = $request->validate([
                'name' => 'sometimes|required|string|max:255',
                'price' => 'nullable|numeric|min:0',
                'currency' => 'nullable|string|max:10',
                'type' => 'sometimes|required|in:job_post,promotion,subscription',
                'plan_type' => 'sometimes|required|string|in:subscription,promotion,advert_slot',
                'is_default' => 'boolean',
                'sort_order' => 'integer',
                'price_ngn' => 'sometimes|required|numeric|min:0',
                'price_usd' => 'sometimes|required|numeric|min:0',
                'duration_days' => 'sometimes|required|integer|min:0',
                'description' => 'nullable|string',
                'features' => 'nullable|array',
                'is_active' => 'boolean',
            ]);

            if (isset($validated['price_ngn'])) {
                $validated['price'] = $validated['price_ngn'];
            }

            // Ensure only one default plan exists
            if (!empty($validated['is_default']) && $validated['is_default'] && ($validated['plan_type'] ?? $plan->plan_type) === 'subscription') {
                PricingPlan::where('plan_type', 'subscription')
                    ->where('id', '!=', $plan->id)
                    ->update(['is_default' => false]);
            }

            $plan->update($validated);
            
            if ($request->has('features') && is_array($request->features)) {
                $plan->planFeatures()->delete();
                foreach ($request->features as $key => $value) {
                    $plan->planFeatures()->create([
                        'key' => $key,
                        'value' => $value
                    ]);
                }
            }

            return response()->json($plan);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update pricing plan', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Set a pricing plan as default.
     */
    public function setDefault($id)
    {
        try {
            $plan = PricingPlan::findOrFail($id);

            if ($plan->plan_type !== 'subscription') {
                return response()->json(['error' => 'Only subscription plans can be set as default'], 400);
            }

            // Reset all other defaults
            PricingPlan::where('plan_type', 'subscription')->update(['is_default' => false]);

            $plan->update(['is_default' => true]);

            return response()->json([
                'success' => true,
                'message' => "{$plan->name} is now marked as the default plan."
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to set default pricing plan', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy($id)
    {
        try {
            $plan = PricingPlan::findOrFail($id);

            // Don't allow deleting default plan
            if ($plan->is_default) {
                return response()->json(['error' => 'The default subscription plan cannot be deleted.'], 400);
            }

            $plan->delete();

            return response()->json(null, 204);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete pricing plan'], 500);
        }
    }
}
