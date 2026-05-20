<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ApiSource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class ApiSourceController extends Controller
{
    public function index()
    {
        try {
            return response()->json(['data' => ApiSource::all()]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch API sources'], 500);
        }
    }

    public function store(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => 'required|string',
                'provider' => 'required|string',
                'endpoint' => 'required|string',
                'api_key' => 'nullable|string',
                'config' => 'nullable|array',
                'is_active' => 'boolean',
            ]);

            $source = ApiSource::create($data);
            return response()->json(['data' => $source, 'message' => 'API source created successfully'], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to create API source', 'details' => $e->getMessage()], 500);
        }
    }

    public function show(ApiSource $apiSource)
    {
        try {
            return response()->json(['data' => $apiSource]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch API source', 'details' => $e->getMessage()], 500);
        }
    }

    public function update(Request $request, ApiSource $apiSource)
    {
        try {
            $data = $request->validate([
                'name' => 'string',
                'provider' => 'string',
                'endpoint' => 'string',
                'api_key' => 'nullable|string',
                'config' => 'nullable|array',
                'is_active' => 'boolean',
            ]);

            $apiSource->update($data);
            return response()->json(['data' => $apiSource, 'message' => 'API source updated successfully']);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update API source', 'details' => $e->getMessage()], 500);
        }
    }

    public function destroy(ApiSource $apiSource)
    {
        try {
            $apiSource->delete();
            return response()->json(['message' => 'API source deleted successfully']);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete API source'], 500);
        }
    }
}
