<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdvertSlot;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;

class AdvertSlotController extends Controller
{
    /**
     * List all slots.
     */
    public function index()
    {
        try {
            $slots = AdvertSlot::latest()->get();
            return response()->json($slots);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch slots'], 500);
        }
    }

    /**
     * Store new slot.
     */
    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'placement' => 'required|string|max:255',
                'dimensions' => 'required|string|max:50',
                'price_ngn_per_day' => 'required|numeric|min:0',
                'price_usd_per_day' => 'required|numeric|min:0',
                'description' => 'nullable|string',
                'is_active' => 'boolean',
            ]);

            $validated['slug'] = Str::slug($validated['name']);

            // Ensure unique slug
            $existing = AdvertSlot::where('slug', $validated['slug'])->first();
            if ($existing) {
                $validated['slug'] .= '-' . Str::random(4);
            }

            $slot = AdvertSlot::create($validated);

            return response()->json($slot, 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to create slot', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Update slot.
     */
    public function update(Request $request, $id)
    {
        try {
            $slot = AdvertSlot::findOrFail($id);

            $validated = $request->validate([
                'name' => 'sometimes|required|string|max:255',
                'placement' => 'sometimes|required|string|max:255',
                'dimensions' => 'sometimes|required|string|max:50',
                'price_ngn_per_day' => 'sometimes|required|numeric|min:0',
                'price_usd_per_day' => 'sometimes|required|numeric|min:0',
                'description' => 'nullable|string',
                'is_active' => 'boolean',
                'is_vacant' => 'boolean',
            ]);

            if (isset($validated['name'])) {
                $validated['slug'] = Str::slug($validated['name']);
            }

            $slot->update($validated);

            return response()->json($slot);
        } catch (ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update slot', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Delete slot.
     */
    public function destroy($id)
    {
        try {
            $slot = AdvertSlot::findOrFail($id);

            // Soft check: can we delete?
            if ($slot->bookings()->where('status', 'active')->exists()) {
                return response()->json(['error' => 'Cannot delete slot with active advertiser bookings.'], 400);
            }

            $slot->delete();

            return response()->json(null, 204);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete slot'], 500);
        }
    }
}
