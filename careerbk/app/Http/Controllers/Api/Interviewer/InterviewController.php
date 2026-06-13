<?php

namespace App\Http\Controllers\Api\Interviewer;

use App\Http\Controllers\Controller;
use App\Models\Interview;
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
     * Show interview details.
     */
    public function show(Request $request, $id)
    {
        try {
            $interviewer = $request->user();
            $assignedJobIds = $interviewer->assignedJobs()->pluck('job_postings.id');

            $interview = Interview::with([
                'application.user', 
                'application.jobPosting', 
                'application.notes.author',
                'application.timelineEvents',
                'application.attempts.assessment',
                'interviewers'
            ])
                ->whereHas('application', function ($query) use ($assignedJobIds) {
                    $query->whereIn('job_posting_id', $assignedJobIds);
                })
                ->findOrFail($id);

            return response()->json($interview);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed to fetch interview details: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch interview details'], 500);
        }
    }

    /**
     * Update an interview.
     */
    public function update(Request $request, $id)
    {
        try {
            $interviewer = $request->user();
            $assignedJobIds = $interviewer->assignedJobs()->pluck('job_postings.id');

            $interview = Interview::whereHas('application', function ($query) use ($assignedJobIds) {
                $query->whereIn('job_posting_id', $assignedJobIds);
            })->findOrFail($id);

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
     * Resend reminder for an interview.
     */
    public function remind(Request $request, $id)
    {
        try {
            $interviewer = $request->user();
            $assignedJobIds = $interviewer->assignedJobs()->pluck('job_postings.id');

            $interview = Interview::whereHas('application', function ($query) use ($assignedJobIds) {
                $query->whereIn('job_posting_id', $assignedJobIds);
            })->findOrFail($id);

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
    public function complete(Request $request, $id)
    {
        try {
            $interviewer = $request->user();
            $assignedJobIds = $interviewer->assignedJobs()->pluck('job_postings.id');

            $interview = Interview::whereHas('application', function ($query) use ($assignedJobIds) {
                $query->whereIn('job_posting_id', $assignedJobIds);
            })->findOrFail($id);

            $this->interviewService->complete($interview);

            return response()->json($interview);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed to complete interview: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to complete interview'], 500);
        }
    }
}
