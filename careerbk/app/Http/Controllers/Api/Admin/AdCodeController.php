<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdCode;
use Illuminate\Http\Request;

class AdCodeController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = AdCode::query();
        
        if ($request->has('position')) {
            $query->where('position', $request->position);
        }
        
        $adCodes = $query->orderBy('priority', 'desc')->orderBy('created_at', 'desc')->get();
        return response()->json($adCodes);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'ad_type' => 'required|string|max:100',
            'code' => 'required|string',
            'position' => 'required|string|max:100',
            'pages' => 'required|array',
            'is_active' => 'boolean',
            'priority' => 'integer',
            'notes' => 'nullable|string',
        ]);

        $adCode = AdCode::create($validated);
        
        return response()->json($adCode, 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $adCode = AdCode::findOrFail($id);
        return response()->json($adCode);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $adCode = AdCode::findOrFail($id);
        
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'ad_type' => 'required|string|max:100',
            'code' => 'required|string',
            'position' => 'required|string|max:100',
            'pages' => 'required|array',
            'is_active' => 'boolean',
            'priority' => 'integer',
            'notes' => 'nullable|string',
        ]);

        $adCode->update($validated);
        
        return response()->json($adCode);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $adCode = AdCode::findOrFail($id);
        $adCode->delete();
        
        return response()->json(['message' => 'Ad code deleted successfully']);
    }

    /**
     * Toggle the active status.
     */
    public function toggle(string $id)
    {
        $adCode = AdCode::findOrFail($id);
        $adCode->is_active = !$adCode->is_active;
        $adCode->save();
        
        return response()->json($adCode);
    }

    /**
     * Serve active ad codes for the public frontend.
     * Returns ALL active ad codes by default so the frontend context can cache them.
     * Optional ?page=homepage&position=right_sidebar filtering is supported.
     */
    public function serve(Request $request)
    {
        $query = AdCode::where('is_active', true);

        $pageFilter = $request->query('page');
        if ($pageFilter) {
            $query->where(function ($q) use ($pageFilter) {
                $q->whereJsonContains('pages', $pageFilter)
                  ->orWhereJsonContains('pages', 'all');
            });
        }

        $position = $request->query('position');
        if ($position) {
            $query->where('position', $position);
        }

        $adCodes = $query->orderBy('priority', 'desc')->get();
        return response()->json($adCodes);
    }
}
