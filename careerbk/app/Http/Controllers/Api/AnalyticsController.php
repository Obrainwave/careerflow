<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\WebVitalLog;
use Illuminate\Http\Request;

class AnalyticsController extends Controller
{
    /**
     * Store a web vital metric.
     */
    public function logVital(Request $request)
    {
        try {
            $validated = $request->validate([
                'name' => 'required|string|max:10',
                'value' => 'required|numeric',
                'path' => 'required|string',
                'id' => 'nullable|string',
            ]);

            WebVitalLog::create([
                'name' => $validated['name'],
                'value' => $validated['value'],
                'path' => $validated['path'],
                'metric_id' => $validated['id'] ?? null,
            ]);

            return response()->json(['status' => 'logged'], 201);
        } catch (\Exception $e) {
            // Silently fail for vitals to avoid breaking frontend
            return response()->json(['status' => 'error'], 200);
        }
    }
}
