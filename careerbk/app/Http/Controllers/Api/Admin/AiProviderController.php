<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiProvider;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Log;

class AiProviderController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        try {
            return response()->json([
                'data' => AiProvider::orderBy('priority')->get()
            ]);
        } catch (\Exception $e) {
            Log::error('Admin\AiProviderController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch AI providers'], 500);
        }
    }
 
    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => 'required|string',
                'driver' => 'required|string',
                'base_url' => 'nullable|url',
                'api_key' => 'required|string',
                'model' => 'required|string',
                'type' => 'required|in:text,embedding',
                'priority' => 'integer',
                'is_active' => 'boolean',
            ]);
 
            $provider = AiProvider::create($data);
 
            return response()->json(['data' => $provider, 'message' => 'AI Provider created successfully'], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Admin\AiProviderController@store failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create AI provider'], 500);
        }
    }
 
    /**
     * Display the specified resource.
     */
    public function show(AiProvider $aiProvider)
    {
        try {
            return response()->json(['data' => $aiProvider]);
        } catch (\Exception $e) {
            Log::error('Admin\AiProviderController@show failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch AI provider'], 500);
        }
    }
 
    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, AiProvider $aiProvider)
    {
        try {
            $data = $request->validate([
                'name' => 'string',
                'driver' => 'string',
                'base_url' => 'nullable|url',
                'api_key' => 'string',
                'model' => 'string',
                'type' => 'in:text,embedding',
                'priority' => 'integer',
                'is_active' => 'boolean',
            ]);
 
            $aiProvider->update($data);
 
            return response()->json(['data' => $aiProvider, 'message' => 'AI Provider updated successfully']);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Admin\AiProviderController@update failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to update AI provider'], 500);
        }
    }
 
    /**
     * Remove the specified resource from storage.
     */
    public function destroy(AiProvider $aiProvider)
    {
        try {
            $aiProvider->delete();
            return response()->json(['message' => 'AI Provider deleted successfully']);
        } catch (\Exception $e) {
            Log::error('Admin\AiProviderController@destroy failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete AI provider'], 500);
        }
    }
}
