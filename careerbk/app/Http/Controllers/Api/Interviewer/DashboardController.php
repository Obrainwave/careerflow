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
        $interviewer = $request->user();

        $interviews = Interview::with(['application.candidate', 'application.jobPosting'])
            ->whereHas('interviewers', function ($query) use ($interviewer) {
                $query->where('user_id', $interviewer->id);
            })
            ->orderBy('scheduled_at', 'asc')
            ->get();

        return response()->json($interviews);
    }

    /**
     * Show interview details.
     */
    public function show(Request $request, $id)
    {
        $interviewer = $request->user();

        $interview = Interview::with(['application.candidate', 'application.jobPosting', 'application.notes.author'])
            ->whereHas('interviewers', function ($query) use ($interviewer) {
                $query->where('user_id', $interviewer->id);
            })
            ->findOrFail($id);

        return response()->json($interview);
    }

    /**
     * Complete an interview.
     */
    public function complete(Request $request, $id)
    {
        $interviewer = $request->user();

        $interview = Interview::whereHas('interviewers', function ($query) use ($interviewer) {
            $query->where('user_id', $interviewer->id);
        })->findOrFail($id);

        $this->interviewService->complete($interview);

        return response()->json($interview);
    }
}
