<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\JobPosting;
use App\Models\Company;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class ApplicationController extends Controller
{
    /**
     * List applications for a specific job.
     */
    public function index(Request $request, $jobId)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            $job = JobPosting::whereIn('company_id', $companyIds)->findOrFail($jobId);

            $applications = JobApplication::where('job_posting_id', $job->id)
                ->with(['user', 'resume'])
                ->latest()
                ->get();

            return response()->json($applications);
        } catch (\Exception $e) {
            Log::error($e->getMessage());
            return response()->json(['error' => $e->getMessage() ?? 'Failed to fetch applications'], 500);
        }
    }

    /**
     * Show application details for employer.
     */
    public function show(Request $request, $id)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            
            $application = JobApplication::with(['user', 'resume', 'jobPosting', 'stage', 'attempts.assessment'])
                ->whereHas('jobPosting', function($query) use ($companyIds) {
                    $query->whereIn('company_id', $companyIds);
                })
                ->findOrFail($id);
                
            // Fetch candidate's other applications to this company
            $otherApplications = JobApplication::with(['jobPosting', 'stage'])
                ->where('user_id', $application->user_id)
                ->where('id', '!=', $application->id)
                ->whereHas('jobPosting', function($query) use ($companyIds) {
                    $query->whereIn('company_id', $companyIds);
                })
                ->orderBy('created_at', 'desc')
                ->get();
                
            // Fetch ALL attempts for this candidate across this company
            $allCompanyApplicationIds = JobApplication::where('user_id', $application->user_id)
                ->whereHas('jobPosting', function($query) use ($companyIds) {
                    $query->whereIn('company_id', $companyIds);
                })->pluck('id');
                
            $allAttempts = \App\Models\CandidateAttempt::with('assessment')
                ->whereIn('application_id', $allCompanyApplicationIds)
                ->orderBy('created_at', 'desc')
                ->get();
                
            $response = $application->toArray();
            $response['other_applications'] = $otherApplications;
            $response['all_attempts'] = $allAttempts; // this avoids the need to iterate app->attempts on frontend if we want all

            return response()->json($response);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Application not found'], 404);
        }
    }

    /**
     * Update application stage (Kanban move) and notes.
     */
    public function update(Request $request, $id)
    {
        try {
            $request->validate([
                'pipeline_stage_id' => 'sometimes|exists:pipeline_stages,id',
                'employer_notes' => 'sometimes|nullable|string',
            ]);

            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            
            $application = JobApplication::whereHas('jobPosting', function($query) use ($companyIds) {
                    $query->whereIn('company_id', $companyIds);
                })
                ->findOrFail($id);

            $oldStageId = $application->pipeline_stage_id;
            
            $application->update($request->only(['pipeline_stage_id', 'employer_notes']));

            if ($request->has('pipeline_stage_id') && $request->pipeline_stage_id != $oldStageId) {
                $application->update(['stage_changed_at' => now()]);

                app(\App\Services\TimelineService::class)->log(
                    $application->id,
                    'stage_moved',
                    ['from_stage_id' => $oldStageId, 'to_stage_id' => $request->pipeline_stage_id],
                    $request->user()->id
                );
                // Anti-spam & Brevo Email logic via NotificationService
                app(NotificationService::class)->notifyCandidateOfStageUpdate($application);
            }

            return response()->json($application);
        } catch (\Exception $e) {
            Log::error("Failed to update application #{$id}: " . $e->getMessage());
            return response()->json(['error' => 'Failed to update application'], 500);
        }
    }

    /**
     * Delete/Reject application permanently.
     */
    public function destroy(Request $request, $id)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            
            $application = JobApplication::whereHas('jobPosting', function($query) use ($companyIds) {
                $query->whereIn('company_id', $companyIds);
            })->findOrFail($id);

            $application->delete();

            return response()->json(['message' => 'Application deleted successfully']);
        } catch (\Exception $e) {
            Log::error("Failed to delete application #{$id}: " . $e->getMessage());
            return response()->json(['error' => 'Failed to delete application'], 500);
        }
    }
}
