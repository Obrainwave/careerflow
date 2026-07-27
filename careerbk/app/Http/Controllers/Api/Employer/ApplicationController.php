<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\JobPosting;
use App\Models\Company;
use App\Models\CandidateTimelineEvent;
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
     * Get paginated activity logs for a specific job.
     */
    public function jobActivityLogs(Request $request, $jobId)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            $job = JobPosting::whereIn('company_id', $companyIds)->findOrFail($jobId);

            $query = CandidateTimelineEvent::with(['user', 'application.user'])
                ->whereHas('application', function($q) use ($job) {
                    $q->where('job_posting_id', $job->id);
                });

            if ($request->filled('search')) {
                $search = $request->search;
                $query->whereHas('application.user', function($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%");
                });
            }

            if ($request->filled('event_type')) {
                $query->where('event_type', $request->event_type);
            }

            $logs = $query->latest()->paginate(10);

            return response()->json($logs);
        } catch (\Exception $e) {
            Log::error($e->getMessage());
            return response()->json(['error' => 'Failed to fetch activity logs'], 500);
        }
    }

    /**
     * Show application details for employer.
     */
    public function show(Request $request, $id)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            
            $application = JobApplication::with(['user', 'resume', 'jobPosting', 'stage', 'attempts.assessment', 'notes.author', 'ratings.rater', 'offer'])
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

                // Refresh so in-memory model reflects the new pipeline_stage_id
                // before NotificationService reads it for spam-guard and stage lookup.
                $application->refresh();

                $oldStageName = \App\Models\PipelineStage::find($oldStageId)->name ?? null;
                $newStageName = \App\Models\PipelineStage::find($request->pipeline_stage_id)->name ?? null;

                app(\App\Services\TimelineService::class)->log(
                    $application->id,
                    'stage_moved',
                    [
                        'from_stage_id' => $oldStageId, 
                        'to_stage_id' => $request->pipeline_stage_id,
                        'from_stage' => $oldStageName,
                        'to_stage' => $newStageName
                    ],
                    $request->user()->id
                );
                // Anti-spam & Brevo Email logic via NotificationService
                app(NotificationService::class)->notifyCandidateOfStageUpdate($application);

                $stage = \App\Models\PipelineStage::find($request->pipeline_stage_id);
                if ($stage && $stage->type === 'interview') {
                    app(\App\Services\InterviewService::class)->createPendingInterview($application, $stage->id);
                }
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

    /**
     * Return the timeline events for a specific application (employer-scoped).
     */
    public function timeline(Request $request, $id)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            $application = JobApplication::whereHas('jobPosting', fn($q) => $q->whereIn('company_id', $companyIds))
                ->findOrFail($id);

            $events = CandidateTimelineEvent::with('user:id,name')
                ->where('application_id', $application->id)
                ->orderBy('created_at', 'desc')
                ->get();

            return response()->json($events);
        } catch (\Exception $e) {
            Log::error("Failed to fetch timeline for application #{$id}: " . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch timeline'], 500);
        }
    }
}
