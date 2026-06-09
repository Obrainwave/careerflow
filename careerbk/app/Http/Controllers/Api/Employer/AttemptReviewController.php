<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\CandidateAttempt;
use App\Models\AttemptAnswer;
use App\Models\Company;
use App\Services\AssessmentService;
use Illuminate\Http\Request;

class AttemptReviewController extends Controller
{
    protected $assessmentService;

    public function __construct(AssessmentService $assessmentService)
    {
        $this->assessmentService = $assessmentService;
    }

    /**
     * List attempts for a specific job or assessment.
     */
    public function index(Request $request)
    {
        $company = Company::where('user_id', $request->user()->id)->first();

        $query = CandidateAttempt::with(['application.user', 'assessment', 'application.jobPosting'])
            ->whereHas('application.jobPosting', function ($q) use ($company) {
                $q->where('company_id', $company->id);
            })
            ->whereIn('status', ['submitted', 'graded']);

        if ($request->filled('job_id') && $request->job_id !== 'all') {
            $query->whereHas('application', function ($q) use ($request) {
                $q->where('job_posting_id', $request->job_id);
            });
        }

        if ($request->filled('assessment_id')) {
            $query->where('assessment_id', $request->assessment_id);
        }
        
        if ($request->filled('search')) {
            $search = $request->search;
            $query->whereHas('application.user', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($request->filled('date_filter')) {
            $dateFilter = $request->date_filter;
            if ($dateFilter === 'today') {
                $query->whereDate('submitted_at', today());
            } elseif ($dateFilter === '7days') {
                $query->where('submitted_at', '>=', now()->subDays(7));
            } elseif ($dateFilter === '30days') {
                $query->where('submitted_at', '>=', now()->subDays(30));
            }
        }

        $attempts = $query->orderBy('submitted_at', 'desc')->paginate(20);

        return response()->json($attempts);
    }

    /**
     * View an attempt (with full answers and correctness).
     */
    public function show(Request $request, $id)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        
        $attempt = CandidateAttempt::with(['answers.question', 'application.user', 'application.jobPosting', 'assessment'])
            ->findOrFail($id);

        // Verify the attempt belongs to a job posting owned by this company
        if ($attempt->application->jobPosting->company_id !== $company->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        return response()->json($attempt);
    }

    /**
     * Manually grade a specific answer (for essay/coding).
     */
    public function gradeAnswer(Request $request, $id, $answerId)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        
        $attempt = CandidateAttempt::with(['application.jobPosting'])
            ->findOrFail($id);

        if ($attempt->application->jobPosting->company_id !== $company->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $answer = AttemptAnswer::where('attempt_id', $attempt->id)->findOrFail($answerId);

        $request->validate([
            'is_correct' => 'required|boolean',
            'score_awarded' => 'required|numeric|min:0',
        ]);

        try {
            $updatedAttempt = $this->assessmentService->gradeAnswer($answer, $request->is_correct, $request->score_awarded);
            return response()->json($updatedAttempt->load('answers.question'));
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 400);
        }
    }
}
