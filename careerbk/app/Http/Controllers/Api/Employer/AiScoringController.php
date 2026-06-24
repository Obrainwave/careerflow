<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class AiScoringController extends Controller
{
    /**
     * Retry AI Scoring for an application that failed.
     */
    public function retry(Request $request, $id)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            
            // Validate the application belongs to this employer's jobs
            $application = JobApplication::whereHas('jobPosting', function ($query) use ($companyIds) {
                $query->whereIn('company_id', $companyIds);
            })->findOrFail($id);

            if ($application->ai_status !== 'failed') {
                return response()->json(['error' => 'Only failed AI scoring attempts can be retried.'], 422);
            }

            // Ensure job posting still has AI scoring enabled
            $job = $application->jobPosting;
            if (!$job->ai_scoring_enabled) {
                return response()->json(['error' => 'AI scoring is not enabled for this job posting.'], 422);
            }

            // Reset AI status to pending
            $application->update(['ai_status' => 'pending']);

            // Dispatch job
            \App\Jobs\ProcessApplicationAiScore::dispatch($application->id);

            return response()->json(['message' => 'AI scoring queued for retry.']);

        } catch (\Exception $e) {
            Log::error('Failed to retry AI scoring: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to retry AI scoring'], 500);
        }
    }
}
