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
        $company = $request->user()->company;
        
        $interviews = Interview::with(['application.candidate', 'application.jobPosting', 'interviewers'])
            ->whereHas('application.jobPosting', function ($query) use ($company) {
                $query->where('company_id', $company->id);
            })
            ->orderBy('scheduled_at', 'asc')
            ->get();

        return response()->json($interviews);
    }

    /**
     * List interviews for a specific application.
     */
    public function applicationInterviews(Request $request, $jobId, $appId)
    {
        $application = JobApplication::where('job_posting_id', $jobId)
            ->where('id', $appId)
            ->firstOrFail();

        $interviews = $application->interviews()->with('interviewers')->get();

        return response()->json($interviews);
    }

    /**
     * Schedule a new interview.
     */
    public function store(Request $request, $jobId, $appId)
    {
        $application = JobApplication::where('job_posting_id', $jobId)
            ->where('id', $appId)
            ->firstOrFail();

        $validated = $request->validate([
            'pipeline_stage_id' => 'required|exists:pipeline_stages,id',
            'type' => 'required|in:external,physical,video_offline',
            'scheduled_at' => 'required|date',
            'duration_minutes' => 'nullable|integer|min:1',
            'meeting_link' => 'nullable|url',
            'physical_address' => 'nullable|string',
            'notes' => 'nullable|string',
            'interviewer_ids' => 'nullable|array',
            'interviewer_ids.*' => 'exists:users,id',
        ]);

        $interview = $this->interviewService->schedule($application, $validated);

        return response()->json($interview->load('interviewers'), 201);
    }

    /**
     * Update an interview.
     */
    public function update(Request $request, $jobId, $appId, $id)
    {
        $interview = Interview::where('application_id', $appId)->findOrFail($id);

        $validated = $request->validate([
            'pipeline_stage_id' => 'sometimes|exists:pipeline_stages,id',
            'type' => 'sometimes|in:external,physical,video_offline',
            'scheduled_at' => 'sometimes|date',
            'duration_minutes' => 'nullable|integer|min:1',
            'meeting_link' => 'nullable|url',
            'physical_address' => 'nullable|string',
            'notes' => 'nullable|string',
            'interviewer_ids' => 'nullable|array',
            'interviewer_ids.*' => 'exists:users,id',
        ]);

        $interview = $this->interviewService->update($interview, $validated);

        return response()->json($interview->load('interviewers'));
    }

    /**
     * Cancel an interview.
     */
    public function destroy(Request $request, $jobId, $appId, $id)
    {
        $interview = Interview::where('application_id', $appId)->findOrFail($id);
        $this->interviewService->cancel($interview);

        return response()->json(null, 204);
    }

    /**
     * Complete an interview.
     */
    public function complete(Request $request, $jobId, $appId, $id)
    {
        $interview = Interview::where('application_id', $appId)->findOrFail($id);
        $this->interviewService->complete($interview);

        return response()->json($interview);
    }
}
