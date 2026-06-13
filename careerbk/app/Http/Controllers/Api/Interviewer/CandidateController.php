<?php
namespace App\Http\Controllers\Api\Interviewer;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\JobPosting;
use App\Models\CandidateTimelineEvent;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class CandidateController extends Controller
{
    private function getAssignedJobIds(Request $request)
    {
        return $request->user()->assignedJobs()->pluck('job_postings.id');
    }

    public function index(Request $request)
    {
        try {
            $jobIds = $this->getAssignedJobIds($request);
            $applications = JobApplication::whereIn('job_posting_id', $jobIds)
                ->with(['user', 'resume', 'jobPosting', 'stage', 'timelineEvents.user'])
                ->latest()
                ->get();
            return response()->json($applications);
        } catch (\Exception $e) {
            Log::error('Failed to fetch assigned candidates: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch candidates'], 500);
        }
    }

    public function jobApplications(Request $request, $jobId)
    {
        try {
            $jobIds = $this->getAssignedJobIds($request);
            if (!$jobIds->contains($jobId)) {
                return response()->json(['error' => 'Unauthorized or Job not found'], 403);
            }

            $applications = JobApplication::where('job_posting_id', $jobId)
                ->with(['user', 'resume', 'jobPosting', 'stage', 'attempts.assessment', 'timelineEvents.user'])
                ->latest()
                ->get();
            return response()->json($applications);
        } catch (\Exception $e) {
            Log::error('Failed to fetch assigned job applications: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch applications'], 500);
        }
    }

    public function jobActivityLogs(Request $request, $jobId)
    {
        try {
            $jobIds = $this->getAssignedJobIds($request);
            if (!$jobIds->contains($jobId)) {
                return response()->json(['error' => 'Unauthorized or Job not found'], 403);
            }

            $query = CandidateTimelineEvent::with(['user', 'application.user'])
                ->whereHas('application', function($q) use ($jobId) {
                    $q->where('job_posting_id', $jobId);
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
            Log::error('Failed to fetch assigned job activity logs: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch activity logs'], 500);
        }
    }

    public function show(Request $request, $id)
    {
        try {
            $jobIds = $this->getAssignedJobIds($request);
            $application = JobApplication::with(['user', 'resume', 'jobPosting.pipeline.stages', 'stage', 'attempts.assessment', 'timelineEvents.user', 'notes.author', 'ratings.rater'])
                ->whereIn('job_posting_id', $jobIds)
                ->findOrFail($id);

            // Fetch candidate's other applications for assigned jobs
            $otherApplications = JobApplication::with(['jobPosting', 'stage'])
                ->where('user_id', $application->user_id)
                ->where('id', '!=', $application->id)
                ->whereIn('job_posting_id', $jobIds)
                ->orderBy('created_at', 'desc')
                ->get();

            $allCompanyApplicationIds = JobApplication::where('user_id', $application->user_id)
                ->whereIn('job_posting_id', $jobIds)
                ->pluck('id');

            $allAttempts = \App\Models\CandidateAttempt::with('assessment')
                ->whereIn('application_id', $allCompanyApplicationIds)
                ->orderBy('created_at', 'desc')
                ->get();

            $response = $application->toArray();
            $response['other_applications'] = $otherApplications;
            $response['all_attempts'] = $allAttempts;

            return response()->json($response);
        } catch (\Exception $e) {
            Log::error('Failed to fetch candidate details: ' . $e->getMessage());
            return response()->json(['error' => 'Application not found'], 404);
        }
    }

    public function updateStage(Request $request, $id)
    {
        try {
            $request->validate([
                'pipeline_stage_id' => 'required|exists:pipeline_stages,id',
            ]);

            $jobIds = $this->getAssignedJobIds($request);
            $application = JobApplication::whereIn('job_posting_id', $jobIds)->findOrFail($id);

            $oldStageId = $application->pipeline_stage_id;
            
            if ($request->pipeline_stage_id != $oldStageId) {
                $application->update([
                    'pipeline_stage_id' => $request->pipeline_stage_id,
                    'stage_changed_at' => now()
                ]);

                app(\App\Services\TimelineService::class)->log(
                    $application->id,
                    'stage_moved',
                    ['from_stage_id' => $oldStageId, 'to_stage_id' => $request->pipeline_stage_id],
                    $request->user()->id
                );
                app(NotificationService::class)->notifyCandidateOfStageUpdate($application);

                $stage = \App\Models\PipelineStage::find($request->pipeline_stage_id);
                if ($stage && $stage->type === 'interview') {
                    app(\App\Services\InterviewService::class)->createPendingInterview($application, $stage->id);
                }
            }

            return response()->json($application->load('timelineEvents.user'));
        } catch (\Exception $e) {
            Log::error("Failed to update candidate stage #{$id}: " . $e->getMessage());
            return response()->json(['error' => 'Failed to update candidate stage'], 500);
        }
    }

    public function destroy(Request $request, $id)
    {
        try {
            $jobIds = $this->getAssignedJobIds($request);
            $application = JobApplication::whereIn('job_posting_id', $jobIds)->findOrFail($id);
            $application->delete();
            return response()->json(['message' => 'Application deleted successfully']);
        } catch (\Exception $e) {
            Log::error("Failed to delete candidate #{$id}: " . $e->getMessage());
            return response()->json(['error' => 'Failed to delete application'], 500);
        }
    }
}
