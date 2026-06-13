<?php

namespace App\Http\Controllers\Api\Interviewer;

use App\Http\Controllers\Controller;
use App\Models\Interview;
use App\Services\InterviewService;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    protected InterviewService $interviewService;

    public function __construct(InterviewService $interviewService)
    {
        $this->interviewService = $interviewService;
    }

    /**
     * List upcoming interviews assigned to the interviewer.
     */
    public function index(Request $request)
    {
        try {
            $interviewer = $request->user();

            $assignedJobIds = $interviewer->assignedJobs()->pluck('job_postings.id');

            $interviews = Interview::with(['application.user', 'application.jobPosting', 'interviewers'])
                ->whereHas('application', function ($query) use ($assignedJobIds) {
                    $query->whereIn('job_posting_id', $assignedJobIds);
                })
                ->orderBy('scheduled_date', 'asc')
                ->orderBy('scheduled_time', 'asc')
                ->get();

            $totalJobs = $assignedJobIds->count();
            $totalApplications = \App\Models\JobApplication::whereIn('job_posting_id', $assignedJobIds)->count();

            return response()->json([
                'interviews' => $interviews,
                'total_assigned_jobs' => $totalJobs,
                'total_applications' => $totalApplications
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed to fetch interviewer dashboard: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch dashboard'], 500);
        }
    }

}
