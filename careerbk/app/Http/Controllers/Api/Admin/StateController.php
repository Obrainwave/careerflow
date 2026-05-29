<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\State;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class StateController extends Controller
{
    public function index(Request $request)
    {
        try {
            $query = State::with('country')->withCount('cities');
            if ($request->filled('q')) {
                $query->where('name', 'ilike', '%' . $request->q . '%');
            }
            if ($request->filled('country_id')) {
                $query->where('country_id', $request->country_id);
            }
            return response()->json(
                $query->orderBy('name')->paginate($request->input('per_page', 20))
            );
        } catch (\Exception $e) {
            Log::error('Admin\StateController@index: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch states'], 500);
        }
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name'       => 'required|string|max:100',
                'country_id' => 'required|exists:countries,id',
            ]);
            $state = State::create($validated);
            return response()->json($state->load('country')->loadCount('cities'), 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['error' => collect($e->errors())->flatten()->first()], 422);
        } catch (\Exception $e) {
            Log::error('Admin\StateController@store: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create state'], 500);
        }
    }

    public function update(Request $request, State $state)
    {
        try {
            $validated = $request->validate([
                'name'       => 'sometimes|required|string|max:100',
                'country_id' => 'sometimes|required|exists:countries,id',
            ]);
            $state->update($validated);
            return response()->json($state->load('country')->loadCount('cities'));
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['error' => collect($e->errors())->flatten()->first()], 422);
        } catch (\Exception $e) {
            Log::error('Admin\StateController@update: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to update state'], 500);
        }
    }

    public function destroy(State $state)
    {
        try {
            $state->delete();
            return response()->json(null, 204);
        } catch (\Exception $e) {
            Log::error('Admin\StateController@destroy: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete state'], 500);
        }
    }

    public function show(State $state)
    {
        return response()->json($state->load('country')->loadCount('cities'));
    }
}
