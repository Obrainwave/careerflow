<?php
namespace App\Http\Controllers\Api\Interviewer;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class JobController extends Controller
{
    /**
     * Get all jobs assigned to the interviewer.
     */
    public function index(Request $request)
    {
        try {
            $user = $request->user();
            $jobs = $user->assignedJobs()->withCount('applications')->get();
            return response()->json($jobs);
        } catch (\Exception $e) {
            Log::error('Failed to fetch assigned jobs: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch assigned jobs'], 500);
        }
    }

    /**
     * Get a specific job assigned to the interviewer.
     */
    public function show(Request $request, $id)
    {
        try {
            $user = $request->user();
            $job = $user->assignedJobs()->with('pipeline.stages')->findOrFail($id);
            return response()->json($job);
        } catch (\Exception $e) {
            Log::error('Failed to fetch assigned job details: ' . $e->getMessage());
            return response()->json(['error' => 'Job not found or unauthorized'], 404);
        }
    }
}
