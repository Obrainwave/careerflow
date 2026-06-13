<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\Interview;
use App\Models\JobApplication;
use App\Models\JobPosting;
use App\Services\InterviewService;
use Illuminate\Http\Request;

class InterviewController extends Controller
{
    protected InterviewService $interviewService;

    public function __construct(InterviewService $interviewService)
    {
        $this->interviewService = $interviewService;
    }

    /**
     * List all interviews for the employer.
     */
    public function index(Request $request)
    {
        try {
            $company = $request->user()->company;
            
            $interviews = Interview::with(['application.user', 'application.jobPosting', 'interviewers'])
                ->whereHas('application.jobPosting', function ($query) use ($company) {
                    $query->where('company_id', $company->id);
                })
                ->orderBy('scheduled_date', 'asc')
                ->orderBy('scheduled_time', 'asc')
                ->get();

            return response()->json($interviews);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed to fetch interviews: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch interviews'], 500);
        }
    }

    /**
     * Show interview details.
     */
    public function show(Request $request, $id)
    {
        try {
            $company = $request->user()->company;
            
            $interview = Interview::with([
                'application.user', 
                'application.jobPosting', 
                'interviewers',
                'application.notes.author',
                'application.timelineEvents',
                'application.attempts.assessment'
            ])
            ->whereHas('application.jobPosting', function ($query) use ($company) {
                $query->where('company_id', $company->id);
            })
            ->findOrFail($id);

            return response()->json($interview);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed to fetch interview details: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch interview details'], 500);
        }
    }

    /**
     * List interviews for a specific application.
     */
    public function applicationInterviews(Request $request, $jobId, $appId)
    {
        try {
            $application = JobApplication::where('job_posting_id', $jobId)
                ->where('id', $appId)
                ->firstOrFail();

            $interviews = $application->interviews()->with('interviewers')->get();

            return response()->json($interviews);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed to fetch application interviews: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch application interviews'], 500);
        }
    }

    /**
     * Schedule a new interview.
     */
    public function store(Request $request, $jobId, $appId)
    {
        try {
            $application = JobApplication::where('job_posting_id', $jobId)
                ->where('id', $appId)
                ->firstOrFail();

            $validated = $request->validate([
                'pipeline_stage_id' => 'nullable|exists:pipeline_stages,id',
                'type' => 'nullable|in:external,physical,video_offline',
                'scheduled_date' => 'nullable|date',
                'scheduled_time' => 'nullable|date_format:H:i',
                'duration_minutes' => 'nullable|integer|min:1',
                'meeting_link' => 'nullable|url',
                'physical_address' => 'nullable|string',
                'notes' => 'nullable|string',
                'interviewer_ids' => 'nullable|array',
                'interviewer_ids.*' => 'exists:users,id',
            ]);

            $validated['pipeline_stage_id'] = $validated['pipeline_stage_id'] ?? $application->pipeline_stage_id;

            $interview = $this->interviewService->schedule($application, $validated);

            return response()->json($interview->load('interviewers'), 201);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed to schedule interview: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to schedule interview'], 500);
        }
    }

    /**
     * Update an interview.
     */
    public function update(Request $request, $jobId, $appId, $id)
    {
        try {
            $interview = Interview::where('application_id', $appId)->findOrFail($id);
            // \Log::info($request->all());
            $validated = $request->validate([
                'pipeline_stage_id' => 'sometimes|exists:pipeline_stages,id',
                'type' => 'nullable|in:external,physical,video_offline',
                'scheduled_date' => 'nullable|date',
                'scheduled_time' => 'nullable|date_format:H:i',
                'duration_minutes' => 'nullable|integer|min:1',
                'meeting_link' => 'nullable|url',
                'physical_address' => 'nullable|string',
                'notes' => 'nullable|string',
                'interviewer_ids' => 'nullable|array',
                'interviewer_ids.*' => 'exists:users,id',
            ]);

            $interview = $this->interviewService->update($interview, $validated);

            return response()->json($interview->load('interviewers'));
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed to update interview: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to update interview'], 500);
        }
    }

    /**
     * Cancel an interview.
     */
    public function destroy(Request $request, $jobId, $appId, $id)
    {
        try {
            $interview = Interview::where('application_id', $appId)->findOrFail($id);
            $this->interviewService->cancel($interview);

            return response()->json(null, 204);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed to cancel interview: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to cancel interview'], 500);
        }
    }

    /**
     * Resend reminder for an interview.
     */
    public function remind(Request $request, $jobId, $appId, $id)
    {
        try {
            $interview = Interview::where('application_id', $appId)->findOrFail($id);
            $this->interviewService->resendReminder($interview);

            return response()->json(['message' => 'Reminder sent successfully']);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed to resend interview reminder: ' . $e->getMessage());
            return response()->json(['error' => $e->getMessage() ?: 'Failed to resend interview reminder'], 500);
        }
    }

    /**
     * Complete an interview.
     */
    public function complete(Request $request, $jobId, $appId, $id)
    {
        try {
            $interview = Interview::where('application_id', $appId)->findOrFail($id);
            $this->interviewService->complete($interview);

            return response()->json($interview);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed to complete interview: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to complete interview'], 500);
        }
    }
}
