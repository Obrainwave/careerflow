<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\JobPromotionPackage;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class JobPromotionPackageController extends Controller
{
    /**
     * List all packages.
     */
    public function index()
    {
        try {
            $packages = JobPromotionPackage::orderBy('sort_order')
                ->orderBy('price_ngn_per_day')
                ->get();
            return response()->json($packages);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch promotion packages'], 500);
        }
    }

    /**
     * Store new package.
     */
    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'price_ngn_per_day' => 'required|numeric|min:0',
                'price_usd_per_day' => 'required|numeric|min:0',
                'description' => 'nullable|string',
                'features' => 'required|array',
                'features.email_blast_to_candidates' => 'required|boolean',
                'features.homepage_featured' => 'required|boolean',
                'features.advert_slot_placement' => 'required|boolean',
                'is_active' => 'boolean',
                'sort_order' => 'integer',
            ]);

            $package = JobPromotionPackage::create($validated);

            return response()->json($package, 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to create promotion package', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Update package.
     */
    public function update(Request $request, $id)
    {
        try {
            $package = JobPromotionPackage::findOrFail($id);

            $validated = $request->validate([
                'name' => 'sometimes|required|string|max:255',
                'price_ngn_per_day' => 'sometimes|required|numeric|min:0',
                'price_usd_per_day' => 'sometimes|required|numeric|min:0',
                'description' => 'nullable|string',
                'features' => 'sometimes|required|array',
                'features.email_blast_to_candidates' => 'sometimes|required|boolean',
                'features.homepage_featured' => 'sometimes|required|boolean',
                'features.advert_slot_placement' => 'sometimes|required|boolean',
                'is_active' => 'boolean',
                'sort_order' => 'integer',
            ]);

            $package->update($validated);

            return response()->json($package);
        } catch (ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update promotion package', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Remove package.
     */
    public function destroy($id)
    {
        try {
            $package = JobPromotionPackage::findOrFail($id);

            // Soft check: can we delete?
            if ($package->promotions()->where('status', 'active')->exists()) {
                return response()->json(['error' => 'Cannot delete package with active promotions.'], 400);
            }

            $package->delete();

            return response()->json(null, 204);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete promotion package'], 500);
        }
    }
}
