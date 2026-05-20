<?php

namespace App\Http\Controllers\Api\Candidate;

use App\Http\Controllers\Controller;
use App\Models\SavedJob;
use App\Models\JobPosting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class SavedJobController extends Controller
{
    /**
     * List all saved jobs for the authenticated candidate.
     */
    public function index(Request $request)
    {
        try {
            $user = $request->user();

            $savedJobs = SavedJob::where('user_id', $user->id)
                ->with(['jobPosting.company', 'jobPosting.category'])
                ->latest()
                ->get();

            // Format for easy frontend mapping
            $formattedJobs = $savedJobs->map(function ($sj) {
                if (!$sj->jobPosting) return null;
                
                $job = $sj->jobPosting;
                return [
                    'id' => $sj->id,
                    'job_posting_id' => $job->id,
                    'title' => $job->title,
                    'slug' => $job->slug,
                    'location' => $job->location,
                    'type' => $job->type,
                    'salary_metadata' => $job->salary_metadata,
                    'is_active' => $job->is_active,
                    'company' => [
                        'id' => $job->company?->id,
                        'name' => $job->company?->name ?? 'Unknown Company',
                        'logo' => $job->company?->logo,
                    ],
                    'category' => [
                        'id' => $job->category?->id,
                        'name' => $job->category?->name,
                    ],
                    'saved_at' => $sj->created_at,
                ];
            })->filter()->values();

            return response()->json($formattedJobs);
        } catch (\Exception $e) {
            Log::error("Failed to fetch saved jobs: " . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch saved jobs'], 500);
        }
    }

    /**
     * Toggle saving a job posting (save/unsave).
     */
    public function store(Request $request)
    {
        try {
            $request->validate([
                'job_posting_id' => 'required|exists:job_postings,id',
            ]);

            $user = $request->user();
            $jobId = $request->input('job_posting_id');

            // Find if already saved
            $existing = SavedJob::where('user_id', $user->id)
                ->where('job_posting_id', $jobId)
                ->first();

            if ($existing) {
                $existing->delete();
                return response()->json([
                    'saved' => false,
                    'message' => 'Job removed from saved list.',
                ]);
            } else {
                SavedJob::create([
                    'user_id' => $user->id,
                    'job_posting_id' => $jobId,
                ]);
                return response()->json([
                    'saved' => true,
                    'message' => 'Job saved successfully!',
                ], 201);
            }
        } catch (\Exception $e) {
            Log::error("Failed to toggle saved job: " . $e->getMessage());
            return response()->json(['error' => 'Failed to process request'], 500);
        }
    }

    /**
     * Check if a specific job posting is saved by the authenticated user.
     */
    public function check(Request $request, $jobId)
    {
        try {
            $user = $request->user();
            
            $isSaved = SavedJob::where('user_id', $user->id)
                ->where('job_posting_id', $jobId)
                ->exists();

            return response()->json(['saved' => $isSaved]);
        } catch (\Exception $e) {
            return response()->json(['saved' => false]);
        }
    }
}
