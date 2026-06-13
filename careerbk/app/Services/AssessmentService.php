<?php

namespace App\Services;

use App\Models\Assessment;
use App\Models\CandidateAttempt;
use App\Models\JobApplication;
use App\Models\AttemptAnswer;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class AssessmentService
{
    /**
     * Start a new attempt for a candidate.
     */
    public function startAttempt(JobApplication $application, Assessment $assessment)
    {
        // 1. Verify assessment belongs to the application's current stage
        if ($application->pipeline_stage_id !== $assessment->pipeline_stage_id) {
            throw new \Exception("This assessment is not available for your current application stage.");
        }

        // 3. Check if there's an in-progress attempt
        $inProgress = CandidateAttempt::where('application_id', $application->id)
            ->where('assessment_id', $assessment->id)
            ->where('status', 'in_progress')
            ->first();

        if ($inProgress) {
            throw new \Exception("You currently have an in-progress attempt. Please complete it first.");
        }

        // 4. Check max attempts
        $existingAttempts = CandidateAttempt::where('application_id', $application->id)
            ->where('assessment_id', $assessment->id)
            ->count();
            
        if ($existingAttempts >= $assessment->max_attempts) {
            throw new \Exception("Maximum attempts reached for this assessment.");
        }

        // Get questions for this assessment
        $questions = $assessment->questions()->inRandomOrder()->take($assessment->question_count)->get();
        
        if ($questions->isEmpty()) {
            throw new \Exception("This assessment has no questions configured.");
        }

        DB::beginTransaction();
        try {
            $expiresAt = $assessment->time_limit_minutes 
                ? Carbon::now()->addMinutes($assessment->time_limit_minutes)->addMinute() // 1 min grace period
                : null;

            $attempt = CandidateAttempt::create([
                'application_id' => $application->id,
                'assessment_id' => $assessment->id,
                'attempt_number' => $existingAttempts + 1,
                'status' => 'in_progress',
                'started_at' => Carbon::now(),
                'expires_at' => $expiresAt,
            ]);

            foreach ($questions as $question) {
                AttemptAnswer::create([
                    'attempt_id' => $attempt->id,
                    'question_id' => $question->id,
                    'answer' => null,
                ]);
            }

            DB::commit();

            // Timeline: assessment started
            try {
                app(TimelineService::class)->log(
                    $application->id,
                    'assessment_started',
                    [
                        'assessment_id'    => $assessment->id,
                        'assessment_title' => $assessment->title,
                        'attempt_number'   => $existingAttempts + 1,
                    ]
                );
            } catch (\Exception $te) {
                \Illuminate\Support\Facades\Log::warning('Timeline log failed (assessment_started): ' . $te->getMessage());
            }

            return $attempt;
        } catch (\Exception $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Submit and auto-grade an attempt.
     */
    public function submitAttempt(CandidateAttempt $attempt, array $answers)
    {
        if (in_array($attempt->status, ['submitted', 'graded'])) {
            throw new \Exception("This attempt has already been submitted.");
        }

        if ($attempt->expires_at && Carbon::now()->isAfter($attempt->expires_at)) {
            // Can still submit, but maybe flag it? For now just allow submission of whatever they got
        }

        DB::beginTransaction();
        try {
            $totalScore = 0;
            $maxPossibleScore = 0;
            $requiresManualGrading = false;

            // Load attempt answers with the corresponding question details
            $attempt->load('answers.question');

            foreach ($attempt->answers as $record) {
                $q = $record->question;
                $maxPossibleScore += $q->score;

                // Find the submitted answer for this question ID
                $submittedAnswer = $answers[$q->id] ?? null;

                $isCorrect = null;
                $scoreAwarded = 0;
                $extraData = [];

                // Auto-grading logic
                if ($q->type === 'mcq' || $q->type === 'true_false') {
                    if ($submittedAnswer !== null) {
                        $isCorrect = ($submittedAnswer === $q->correct_answer);
                        $scoreAwarded = $isCorrect ? $q->score : 0;
                    } else {
                        $isCorrect = false;
                        $scoreAwarded = 0;
                    }
                } elseif ($q->type === 'multiselect') {
                    if (is_array($submittedAnswer)) {
                        $correctArr = is_array($q->correct_answer) ? $q->correct_answer : [];
                        sort($submittedAnswer);
                        sort($correctArr);
                        $isCorrect = ($submittedAnswer === $correctArr);
                        $scoreAwarded = $isCorrect ? $q->score : 0;
                    } else {
                        $isCorrect = false;
                        $scoreAwarded = 0;
                    }
                } elseif ($q->type === 'coding') {
                    // Load test cases
                    $testCases = $q->testCases;

                    if ($testCases->isEmpty()) {
                        $requiresManualGrading = true;
                        $isCorrect = null;
                        $scoreAwarded = 0;
                    } else {
                        $passedCount = 0;
                        $totalCount = $testCases->count();
                        $codeExecutionService = app(\App\Services\CodeExecutionService::class);
                        
                        $lastCodeOutput = null;
                        $lastExecutionTime = 0;
                        $lastMemoryUsed = 0;

                        foreach ($testCases as $tc) {
                            try {
                                $result = $codeExecutionService->execute($q->language ?? 'python', $submittedAnswer ?? '', $tc->input);
                                
                                $lastCodeOutput = $result['stdout'];
                                $lastExecutionTime = max($lastExecutionTime, $result['execution_time_ms']);
                                $lastMemoryUsed = max($lastMemoryUsed, $result['memory_used_kb']);

                                if ($result['exit_code'] === 0) {
                                    $actual = trim($result['stdout']);
                                    $expected = trim($tc->expected_output);
                                    if ($actual === $expected) {
                                        $passedCount++;
                                    }
                                }
                            } catch (\Exception $e) {
                                \Illuminate\Support\Facades\Log::error("Grading test case failed: " . $e->getMessage());
                            }
                        }

                        $isCorrect = ($passedCount === $totalCount);
                        $scoreAwarded = ($passedCount / $totalCount) * $q->score;

                        $extraData = [
                            'code_output' => $lastCodeOutput,
                            'execution_time_ms' => $lastExecutionTime,
                            'memory_used_kb' => $lastMemoryUsed,
                        ];
                    }
                } elseif ($q->type === 'essay') {
                    // Manual grading needed
                    $requiresManualGrading = true;
                    $isCorrect = null;
                    $scoreAwarded = 0; // Temp 0 until graded
                }

                $record->update(array_merge([
                    'answer' => $submittedAnswer,
                    'is_correct' => $isCorrect,
                    'score' => $scoreAwarded,
                ], $extraData));

                $totalScore += $scoreAwarded;
            }

            // Convert score to percentage
            $percentageScore = $maxPossibleScore > 0 ? ($totalScore / $maxPossibleScore) * 100 : 0;
            $passed = $percentageScore >= ($attempt->assessment->pass_score ?? 50);

            // Note: If requires manual grading, 'passed' might not be accurate yet.
            // But we will save it and let employer override it.

            $attempt->update([
                'status' => 'submitted',
                'submitted_at' => Carbon::now(),
                'score' => $percentageScore,
                'passed' => $requiresManualGrading ? null : $passed, // Nullify passed if manual grading needed
                'grading_metadata' => [
                    'raw_score' => $totalScore,
                    'max_score' => $maxPossibleScore,
                    'requires_manual_grading' => $requiresManualGrading
                ]
            ]);

            // Timeline: assessment submitted
            try {
                app(TimelineService::class)->log(
                    $attempt->application_id,
                    'assessment_submitted',
                    [
                        'assessment_id'           => $attempt->assessment_id,
                        'assessment_title'         => $attempt->assessment->title ?? null,
                        'score'                    => round($percentageScore, 1),
                        'passed'                   => $requiresManualGrading ? null : $passed,
                        'requires_manual_grading'  => $requiresManualGrading,
                    ]
                );
            } catch (\Exception $te) {
                \Illuminate\Support\Facades\Log::warning('Timeline log failed (assessment_submitted): ' . $te->getMessage());
            }

            // Notify Employer
            try {
                $application = $attempt->application;
                $application->load(['user', 'jobPosting.company.user']);
                $employer = $application->jobPosting->company->user;
                $candidate = $application->user;

                if ($employer && $candidate) {
                    $employer->notify(new \App\Notifications\AssessmentSubmitted($attempt));

                    \Illuminate\Support\Facades\Mail::to($employer->email)->queue(new \App\Mail\AssessmentGradedMail(
                        $employer->name,
                        $candidate->name,
                        $application->jobPosting->title,
                        $attempt->assessment->title,
                        number_format($percentageScore, 1),
                        $requiresManualGrading,
                        config('app.frontend_url') . '/company/applications/' . $application->id
                    ));
                }
            } catch (\Exception $e) {
                \Illuminate\Support\Facades\Log::error("Failed to send assessment submitted email: " . $e->getMessage());
            }

            DB::commit();
            return $attempt;
        } catch (\Exception $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Employer grades an essay/coding question manually.
     */
    public function gradeAnswer(AttemptAnswer $answer, bool $isCorrect, $scoreAwarded)
    {
        $answer->update([
            'is_correct' => $isCorrect,
            'score' => $scoreAwarded,
        ]);

        // Recalculate total attempt score
        $attempt = $answer->attempt;
        $attempt->load('answers.question', 'assessment');
        
        $totalScore = 0;
        $maxPossibleScore = 0;
        $requiresManualGrading = false;

        foreach ($attempt->answers as $ans) {
            $maxPossibleScore += $ans->question->score;
            $totalScore += $ans->score ?? 0;
            
            if ($ans->is_correct === null) {
                $requiresManualGrading = true;
            }
        }

        $percentageScore = $maxPossibleScore > 0 ? ($totalScore / $maxPossibleScore) * 100 : 0;
        $passed = $percentageScore >= ($attempt->assessment->pass_score ?? 50);

        $attempt->update([
            'score' => $percentageScore,
            'passed' => $requiresManualGrading ? null : $passed,
            'status' => $requiresManualGrading ? 'submitted' : 'graded',
            'grading_metadata' => [
                'raw_score' => $totalScore,
                'max_score' => $maxPossibleScore,
                'requires_manual_grading' => $requiresManualGrading
            ]
        ]);

        // Timeline: assessment fully graded (no more null answers)
        if (!$requiresManualGrading) {
            try {
                app(TimelineService::class)->log(
                    $attempt->application_id,
                    'assessment_graded',
                    [
                        'assessment_id'    => $attempt->assessment_id,
                        'assessment_title' => $attempt->assessment->title ?? null,
                        'score'            => round($percentageScore, 1),
                        'passed'           => $passed,
                    ]
                );
            } catch (\Exception $te) {
                \Illuminate\Support\Facades\Log::warning('Timeline log failed (assessment_graded): ' . $te->getMessage());
            }
        }

        return $attempt;
    }
}
