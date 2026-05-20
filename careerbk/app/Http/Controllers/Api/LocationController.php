<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Location;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class LocationController extends Controller
{
    /**
     * GET /api/locations
     * Returns all locations for populating the filter dropdown.
     */
    public function index(Request $request)
    {
        try {
            $locations = Location::orderBy('name')->get(['id', 'name', 'slug']);

            return response()->json($locations);
        } catch (\Exception $e) {
            Log::error('LocationController@index failed: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'error'   => 'Failed to fetch locations',
                'details' => $e->getMessage(),
            ], 500);
        }
    }
}
