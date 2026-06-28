<?php

namespace App\Http\Controllers\Api\Candidate;

use App\Http\Controllers\Controller;
use App\Models\Assessment;
use App\Models\CandidateAttempt;
use App\Models\AttemptAnswer;
use App\Services\AssessmentService;
use Illuminate\Http\Request;
use Carbon\Carbon;

class AssessmentController extends Controller
{
    protected $assessmentService;

    public function __construct(AssessmentService $assessmentService)
    {
        $this->assessmentService = $assessmentService;
    }

    /**
     * List all public interview preparation assessments.
     */
    public function index(Request $request)
    {
        $query = Assessment::where('is_preparation', true)
            ->where('is_active', true);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('title', 'ilike', '%' . $search . '%')
                  ->orWhere('description', 'ilike', '%' . $search . '%');
            });
        }

        if ($request->filled('category')) {
            $category = $request->category;
            $query->where(function ($q) use ($category) {
                $q->where('title', 'ilike', '%' . $category . '%')
                  ->orWhere('description', 'ilike', '%' . $category . '%')
                  ->orWhereHas('questions.group', function ($gq) use ($category) {
                      $gq->where('name', 'ilike', '%' . $category . '%');
                  });
            });
        }

        $perPage = (int) $request->get('per_page', 9);
        $paginator = $query->orderBy('created_at', 'desc')->paginate($perPage);
        $userId = $request->user()->id;

        // Attach user specific attempt metrics to each assessment
        $paginator->getCollection()->transform(function ($assessment) use ($userId) {
            $attemptsUsed = CandidateAttempt::where('user_id', $userId)
                ->where('assessment_id', $assessment->id)
                ->count();

            $lastAttempt = CandidateAttempt::where('user_id', $userId)
                ->where('assessment_id', $assessment->id)
                ->orderBy('created_at', 'desc')
                ->first();

            $assessment->attempts_used = $attemptsUsed;
            $assessment->last_score = $lastAttempt ? $lastAttempt->score : null;
            $assessment->last_passed = $lastAttempt ? $lastAttempt->passed : null;
            return $assessment;
        });

        return response()->json($paginator);
    }

    /**
     * Get single preparation assessment details & attempt history.
     */
    public function show(Request $request, $id)
    {
        $assessment = Assessment::where('is_preparation', true)
            ->where('is_active', true)
            ->findOrFail($id);

        $userId = $request->user()->id;
        $attempts = CandidateAttempt::where('user_id', $userId)
            ->where('assessment_id', $assessment->id)
            ->orderBy('created_at', 'desc')
            ->get();

        $attemptsUsed = $attempts->count();
        $remainingAttempts = ($assessment->max_attempts > 0)
            ? max(0, $assessment->max_attempts - $attemptsUsed)
            : 'Unlimited';

        return response()->json([
            'assessment' => $assessment,
            'attempts_used' => $attemptsUsed,
            'remaining_attempts' => $remainingAttempts,
            'history' => $attempts,
        ]);
    }

    /**
     * Start a practice attempt.
     */
    public function start(Request $request, $id)
    {
        $assessment = Assessment::where('is_preparation', true)->findOrFail($id);

        try {
            $attempt = $this->assessmentService->startPreparationAttempt($request->user(), $assessment);
            $attempt->load(['assessment', 'answers.question']);

            $formatted = $this->formatAttemptResponse($attempt, $request->user()->id);
            return response()->json($formatted, 201);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 400);
        }
    }

    /**
     * View an existing attempt.
     */
    public function showAttempt(Request $request, $attemptId)
    {
        $attempt = CandidateAttempt::with(['assessment', 'answers.question'])
            ->findOrFail($attemptId);

        if ($attempt->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Unauthorized access.'], 403);
        }

        $formatted = $this->formatAttemptResponse($attempt, $request->user()->id);
        return response()->json($formatted);
    }

    /**
     * Mid-attempt answer auto-save.
     */
    public function saveAnswer(Request $request, $attemptId)
    {
        $attempt = CandidateAttempt::findOrFail($attemptId);

        if ($attempt->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if ($attempt->status !== 'in_progress') {
            return response()->json(['error' => 'Attempt is no longer in progress.'], 403);
        }

        $request->validate([
            'question_id' => 'required|integer|exists:assessment_questions,id',
            'answer' => 'nullable',
        ]);

        $answerRecord = AttemptAnswer::where('attempt_id', $attemptId)
            ->where('question_id', $request->question_id)
            ->first();

        if (!$answerRecord) {
            return response()->json(['error' => 'Question not part of this attempt.'], 404);
        }

        $answerRecord->update(['answer' => $request->answer]);

        return response()->json(['saved' => true]);
    }

    /**
     * Submit attempt and return result metrics.
     */
    public function submit(Request $request, $attemptId)
    {
        $attempt = CandidateAttempt::findOrFail($attemptId);

        if ($attempt->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $request->validate([
            'answers' => 'present|array',
        ]);

        try {
            $submittedAttempt = $this->assessmentService->submitAttempt($attempt, $request->answers);
            $submittedAttempt->load(['assessment', 'answers.question']);

            $formatted = $this->formatAttemptResponse($submittedAttempt, $request->user()->id);
            return response()->json($formatted);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 400);
        }
    }

    /**
     * Candidate's global preparation history.
     */
    public function history(Request $request)
    {
        $userId = $request->user()->id;

        $history = CandidateAttempt::with('assessment')
            ->where('user_id', $userId)
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($attempt) use ($userId) {
                $totalAttempts = CandidateAttempt::where('user_id', $userId)
                    ->where('assessment_id', $attempt->assessment_id)
                    ->count();

                $maxAttempts = $attempt->assessment ? (int) $attempt->assessment->max_attempts : 0;
                $remainingAttempts = $maxAttempts > 0 ? max(0, $maxAttempts - $totalAttempts) : 999;

                return [
                    'id' => $attempt->id,
                    'assessment_id' => $attempt->assessment_id,
                    'assessment_name' => $attempt->assessment ? $attempt->assessment->title : 'Assessment',
                    'attempt_date' => $attempt->created_at->toIso8601String(),
                    'score' => $attempt->score,
                    'passed' => $attempt->passed,
                    'status' => $attempt->status,
                    'attempt_number' => $attempt->attempt_number,
                    'total_attempts' => $totalAttempts,
                    'max_attempts' => $maxAttempts,
                    'remaining_attempts' => $remainingAttempts,
                ];
            });

        return response()->json($history);
    }

    /**
     * Helper to format attempt data according to status and admin settings.
     */
    private function formatAttemptResponse(CandidateAttempt $attempt, int $userId)
    {
        $formatted = $attempt->toArray();
        $assessment = $attempt->assessment;

        $totalQuestions = count($formatted['answers'] ?? []);
        $attemptedCount = 0;
        $unattemptedCount = 0;
        $correctCount = 0;
        $incorrectCount = 0;

        foreach ($formatted['answers'] as &$answer) {
            $hasAnswer = $answer['answer'] !== null && $answer['answer'] !== '';
            if ($hasAnswer) {
                $attemptedCount++;
            } else {
                $unattemptedCount++;
            }

            if ($attempt->status !== 'in_progress') {
                if ($answer['is_correct'] === true) {
                    $correctCount++;
                } elseif ($answer['is_correct'] === false) {
                    $incorrectCount++;
                }
            }

            // Sanitization logic
            if ($attempt->status === 'in_progress') {
                if (isset($answer['question'])) {
                    unset($answer['question']['correct_answer']);
                    unset($answer['question']['explanation']);
                }
            } else {
                // Submitted or Graded
                if (!$assessment->show_detailed_results) {
                    // Hide question level answers & explanations if disabled by admin
                    if (isset($answer['question'])) {
                        unset($answer['question']['correct_answer']);
                        unset($answer['question']['explanation']);
                    }
                }
            }
        }

        $attemptsUsed = CandidateAttempt::where('user_id', $userId)
            ->where('assessment_id', $attempt->assessment_id)
            ->count();

        $remainingAttempts = ($assessment->max_attempts > 0)
            ? max(0, $assessment->max_attempts - $attemptsUsed)
            : 'Unlimited';

        $formatted['summary_metrics'] = [
            'score' => $attempt->score,
            'passed' => $attempt->passed,
            'pass_score' => $assessment->pass_score,
            'total_questions' => $totalQuestions,
            'attempted_questions' => $attemptedCount,
            'unattempted_questions' => $unattemptedCount,
            'correct_questions' => $correctCount,
            'incorrect_questions' => $incorrectCount,
            'attempts_used' => $attemptsUsed,
            'max_attempts' => $assessment->max_attempts ?: 'Unlimited',
            'remaining_attempts' => $remainingAttempts,
            'show_detailed_results' => (bool)$assessment->show_detailed_results,
        ];

        return $formatted;
    }
}
