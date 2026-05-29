<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\City;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class CityController extends Controller
{
    public function index(Request $request)
    {
        try {
            $query = City::with(['state', 'country'])->withCount('jobs');
            if ($request->filled('q')) {
                $query->where('name', 'ilike', '%' . $request->q . '%');
            }
            if ($request->filled('state_id')) {
                $query->where('state_id', $request->state_id);
            }
            if ($request->filled('country_id')) {
                $query->where('country_id', $request->country_id);
            }
            return response()->json(
                $query->orderBy('name')->paginate($request->input('per_page', 20))
            );
        } catch (\Exception $e) {
            Log::error('Admin\CityController@index: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch cities'], 500);
        }
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name'       => 'required|string|max:100',
                'state_id'   => 'required|exists:states,id',
                'country_id' => 'nullable|exists:countries,id',
            ]);
            $city = City::create($validated);
            return response()->json($city->load(['state', 'country'])->loadCount('jobs'), 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['error' => collect($e->errors())->flatten()->first()], 422);
        } catch (\Exception $e) {
            Log::error('Admin\CityController@store: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create city'], 500);
        }
    }

    public function update(Request $request, City $city)
    {
        try {
            $validated = $request->validate([
                'name'       => 'sometimes|required|string|max:100',
                'state_id'   => 'sometimes|required|exists:states,id',
                'country_id' => 'nullable|exists:countries,id',
            ]);
            $city->update($validated);
            return response()->json($city->load(['state', 'country'])->loadCount('jobs'));
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['error' => collect($e->errors())->flatten()->first()], 422);
        } catch (\Exception $e) {
            Log::error('Admin\CityController@update: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to update city'], 500);
        }
    }

    public function destroy(City $city)
    {
        try {
            $city->delete();
            return response()->json(null, 204);
        } catch (\Exception $e) {
            Log::error('Admin\CityController@destroy: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete city'], 500);
        }
    }

    public function show(City $city)
    {
        return response()->json($city->load(['state', 'country'])->loadCount('jobs'));
    }
}
