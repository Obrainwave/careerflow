<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Country;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class CountryController extends Controller
{
    public function index(Request $request)
    {
        try {
            $query = Country::withCount('states');
            if ($request->filled('q')) {
                $query->where('name', 'ilike', '%' . $request->q . '%');
            }
            return response()->json(
                $query->orderBy('name')->paginate($request->input('per_page', 20))
            );
        } catch (\Exception $e) {
            Log::error('Admin\CountryController@index: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch countries'], 500);
        }
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name'      => 'required|string|max:150|unique:countries,name',
                'sortname'  => 'required|string|max:3',
                'phonecode' => 'nullable|integer',
            ]);
            $country = Country::create($validated);
            return response()->json($country->loadCount('states'), 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['error' => collect($e->errors())->flatten()->first()], 422);
        } catch (\Exception $e) {
            Log::error('Admin\CountryController@store: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create country'], 500);
        }
    }

    public function update(Request $request, Country $country)
    {
        try {
            $validated = $request->validate([
                'name'      => 'sometimes|required|string|max:150|unique:countries,name,' . $country->id,
                'sortname'  => 'sometimes|required|string|max:3',
                'phonecode' => 'nullable|integer',
            ]);
            $country->update($validated);
            return response()->json($country->loadCount('states'));
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['error' => collect($e->errors())->flatten()->first()], 422);
        } catch (\Exception $e) {
            Log::error('Admin\CountryController@update: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to update country'], 500);
        }
    }

    public function destroy(Country $country)
    {
        try {
            $country->delete();
            return response()->json(null, 204);
        } catch (\Exception $e) {
            Log::error('Admin\CountryController@destroy: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete country'], 500);
        }
    }

    public function show(Country $country)
    {
        return response()->json($country->loadCount('states'));
    }
}
