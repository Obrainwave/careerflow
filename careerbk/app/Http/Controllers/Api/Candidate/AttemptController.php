<?php

namespace App\Http\Controllers\Api\Candidate;

use App\Http\Controllers\Controller;
use App\Models\Assessment;
use App\Models\AttemptAnswer;
use App\Models\CandidateAttempt;
use App\Models\JobApplication;
use App\Services\AssessmentService;
use App\Services\CodeExecutionService;
use App\Services\ProctoringService;
use App\Services\FeatureRegistry;
use App\Models\Setting;
use Illuminate\Http\Request;
use Carbon\Carbon;

class AttemptController extends Controller
{
    protected $assessmentService;

    public function __construct(AssessmentService $assessmentService)
    {
        $this->assessmentService = $assessmentService;
    }

    /**
     * Start an attempt for an application and assessment.
     */
    public function start(Request $request)
    {
        $request->validate([
            'application_id' => 'required|exists:job_applications,id',
            'assessment_id' => 'required|exists:assessments,id',
        ]);

        // Verify the candidate owns the application
        $application = JobApplication::where('user_id', $request->user()->id)
            ->findOrFail($request->application_id);

        $assessment = Assessment::findOrFail($request->assessment_id);
       
        // Check if the assessment is active
        if (!$assessment->is_active) {
            return response()->json(['error' => 'This assessment is currently inactive.'], 403);
        }

        $proctoringMode = $assessment->proctoring_mode;
        $proctoringActive = false;
        if ($proctoringMode !== 'disabled') {
            if ($proctoringMode === 'tabs' || $assessment->tab_monitoring) {
                // Tab monitoring has no special plan feature gate
                $proctoringActive = true;
            } else {
                $subscription = \App\Models\CompanySubscription::where('company_id', $assessment->company_id)->first();
                if ($subscription) {
                    if ($proctoringMode === 'snapshot' && $subscription->hasFeature(FeatureRegistry::SNAPSHOT_PROCTORING)) {
                        $proctoringActive = true;
                    }
                    if ($proctoringMode === 'video' && $subscription->hasFeature(FeatureRegistry::VIDEO_PROCTORING)) {
                        $proctoringActive = true;
                    }
                }
            }
        }

        try {
            $attempt = $this->assessmentService->startAttempt($application, $assessment);
            
            // Return attempt with questions (but WITHOUT correct answers!)
            // Load visible test cases so candidate can test their code
            $attempt->load(['assessment', 'answers.question.testCases' => function ($q) {
                $q->where('is_hidden', false);
            }]);

            // Format response to exclude sensitive data
            $formattedAttempt = $attempt->toArray();
            foreach ($formattedAttempt['answers'] as &$answer) {
                if (isset($answer['question'])) {
                    unset($answer['question']['correct_answer']);
                    unset($answer['question']['explanation']); // Exclude explanation until finished
                }
            }

            if ($proctoringActive) {
                $formattedAttempt['proctoring_settings'] = [
                    'mode'                 => $proctoringMode,
                    'tab_monitoring'       => ($proctoringMode === 'tabs' || $assessment->tab_monitoring),
                    'snapshot_interval'    => Setting::get('proctoring_snapshot_interval', 30),
                    'video_chunk_interval' => Setting::get('proctoring_video_chunk_interval', 10)
                ];
            }

            return response()->json($formattedAttempt, 201);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 400);
        }
    }

    /**
     * Get an existing in-progress attempt.
     */
    public function show(Request $request, $id)
    {
        $attempt = CandidateAttempt::with([
            'assessment',
            'answers.question.testCases' => function ($q) {
                $q->where('is_hidden', false);
            }
        ])->findOrFail($id);
 
        // Verify ownership
        if ($attempt->application->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $formattedAttempt = $attempt->toArray();
        if ($attempt->status === 'in_progress') {
            foreach ($formattedAttempt['answers'] as &$answer) {
                if (isset($answer['question'])) {
                    unset($answer['question']['correct_answer']);
                    unset($answer['question']['explanation']);
                }
            }

            $proctoringActive = false;
            $proctoringMode = $attempt->assessment ? $attempt->assessment->proctoring_mode : 'disabled';
            if ($attempt->assessment && $proctoringMode !== 'disabled') {
                if ($proctoringMode === 'tabs' || $attempt->assessment->tab_monitoring) {
                    $proctoringActive = true;
                } else {
                    $subscription = \App\Models\CompanySubscription::where('company_id', $attempt->assessment->company_id)->first();
                    if ($subscription) {
                        if ($proctoringMode === 'snapshot' && $subscription->hasFeature(FeatureRegistry::SNAPSHOT_PROCTORING)) {
                            $proctoringActive = true;
                        }
                        if ($proctoringMode === 'video' && $subscription->hasFeature(FeatureRegistry::VIDEO_PROCTORING)) {
                            $proctoringActive = true;
                        }
                    }
                }
            }

            if ($proctoringActive) {
                $formattedAttempt['proctoring_settings'] = [
                    'mode'                 => $proctoringMode,
                    'tab_monitoring'       => ($proctoringMode === 'tabs' || $attempt->assessment->tab_monitoring),
                    'snapshot_interval'    => Setting::get('proctoring_snapshot_interval', 30),
                    'video_chunk_interval' => Setting::get('proctoring_video_chunk_interval', 10)
                ];
            }
        } else {
            // Even if submitted/graded, never expose correct answers to candidate
            foreach ($formattedAttempt['answers'] as &$answer) {
                if (isset($answer['question'])) {
                    unset($answer['question']['correct_answer']);
                }
            }
        }

        return response()->json($formattedAttempt);
    }

    /**
     * Submit an attempt.
     */
    public function submit(Request $request, $id)
    {
        $attempt = CandidateAttempt::findOrFail($id);

        // Verify ownership
        if ($attempt->application->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $request->validate([
            'answers' => 'present|array', // key: question_id, value: answer
        ]);

        try {
            $submittedAttempt = $this->assessmentService->submitAttempt($attempt, $request->answers);
            
            // Trigger auto-progression since the candidate completed an assessment stage
            app(\App\Services\PipelineService::class)->autoProgressApplication($attempt->application);

            // Return the finished attempt. Explanations can now be shown, but keep correct answers hidden.
            $submittedAttempt->load([
                'assessment',
                'answers.question.testCases' => function ($q) {
                    $q->where('is_hidden', false);
                }
            ]);
            
            $formattedAttempt = $submittedAttempt->toArray();
            foreach ($formattedAttempt['answers'] as &$answer) {
                if (isset($answer['question'])) {
                    unset($answer['question']['correct_answer']);
                }
            }

            return response()->json($formattedAttempt);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 400);
        }
    }

    /**
     * Run candidate code using Piston.
     */
    public function runCode(Request $request, $id, CodeExecutionService $codeExecutionService)
    {
        $attempt = CandidateAttempt::findOrFail($id);

        // Verify ownership and in-progress status
        if ($attempt->application->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if ($attempt->status !== 'in_progress') {
            return response()->json(['error' => 'This attempt is no longer in progress.'], 403);
        }

        if ($attempt->expires_at && Carbon::now()->isAfter($attempt->expires_at)) {
            return response()->json(['error' => 'This attempt has expired.'], 403);
        }

        $request->validate([
            'question_id' => 'required|exists:assessment_questions,id',
            'code' => 'required|string',
            'language' => 'required|string',
            'test_case_id' => 'nullable|exists:assessment_test_cases,id',
            'custom_input' => 'nullable|string',
        ]);

        // Verify the question is part of this attempt
        $answerRecord = $attempt->answers()->where('question_id', $request->question_id)->first();

        if (!$answerRecord) {
            return response()->json(['error' => 'This question is not part of the current attempt.'], 404);
        }

        $stdin = '';
        if ($request->filled('test_case_id')) {
            // Candidates can only run visible test cases
            $testCase = \App\Models\AssessmentTestCase::where('question_id', $request->question_id)
                ->where('is_hidden', false)
                ->findOrFail($request->test_case_id);
            $stdin = $testCase->input;
        } elseif ($request->filled('custom_input')) {
            $stdin = $request->custom_input;
        }

        try {
            $result = $codeExecutionService->execute($request->language, $request->code, $stdin);
            return response()->json($result);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 400);
        }
    }
    /**
     * Save a single answer mid-attempt (auto-save).
     */
    public function saveAnswer(Request $request, $id)
    {
        $attempt = CandidateAttempt::findOrFail($id);

        if ($attempt->application->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if ($attempt->status !== 'in_progress') {
            return response()->json(['error' => 'Attempt is not in progress.'], 403);
        }

        $request->validate([
            'question_id' => 'required|integer|exists:assessment_questions,id',
            'answer'      => 'nullable',
        ]);

        $answerRecord = AttemptAnswer::where('attempt_id', $id)
            ->where('question_id', $request->question_id)
            ->first();

        if (!$answerRecord) {
            return response()->json(['error' => 'Question not part of this attempt.'], 404);
        }

        $answerRecord->update(['answer' => $request->answer]);

        return response()->json(['saved' => true]);
    }
}
