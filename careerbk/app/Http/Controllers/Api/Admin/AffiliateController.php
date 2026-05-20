<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Affiliate;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class AffiliateController extends Controller
{
    public function index(Request $request)
    {
        try {
            $query = Affiliate::with('destination')->orderBy('priority', 'desc');

            if ($request->has('destination_id')) {
                $query->where('destination_id', $request->destination_id);
            }

            if ($request->has('type')) {
                $query->where('type', $request->type);
            }

            return response()->json($query->paginate($request->query('per_page', 10)));
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch affiliates'], 500);
        }
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'type' => 'required|string|max:255',
                'deep_link' => 'required|string',
                'destination_id' => 'nullable|exists:destinations,id',
                'metadata' => 'nullable|array',
                'priority' => 'integer',
                'is_active' => 'boolean',
            ]);

            $affiliate = Affiliate::create($validated);

            return response()->json($affiliate, 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to create affiliate', 'details' => $e->getMessage()], 500);
        }
    }

    public function show(Affiliate $affiliate)
    {
        try {
            return response()->json($affiliate->load('destination'));
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch affiliate'], 500);
        }
    }

    public function update(Request $request, Affiliate $affiliate)
    {
        try {
            $validated = $request->validate([
                'name' => 'sometimes|required|string|max:255',
                'type' => 'sometimes|required|string|max:255',
                'deep_link' => 'sometimes|required|string',
                'destination_id' => 'nullable|exists:destinations,id',
                'metadata' => 'nullable|array',
                'priority' => 'integer',
                'is_active' => 'boolean',
            ]);

            $affiliate->update($validated);

            return response()->json($affiliate);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update affiliate', 'details' => $e->getMessage()], 500);
        }
    }

    public function destroy(Affiliate $affiliate)
    {
        try {
            $affiliate->delete();
            return response()->json(null, 204);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete affiliate'], 500);
        }
    }
}
