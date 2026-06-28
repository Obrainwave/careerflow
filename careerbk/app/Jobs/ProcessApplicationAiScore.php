<?php

namespace App\Jobs;

use App\Models\JobApplication;
use App\Models\CompanyCredit;
use App\Models\CompanyCreditHistory;
use App\Services\AiService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ProcessApplicationAiScore implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $applicationId;

    /**
     * Create a new job instance.
     */
    public function __construct($applicationId)
    {
        $this->applicationId = $applicationId;
    }

    /**
     * Execute the job.
     */
    public function handle(AiService $aiService): void
    {
        $application = JobApplication::with(['jobPosting.company', 'resume'])->find($this->applicationId);

        if (!$application) {
            return;
        }

        // Rule 1 & 2: Never rescore completed apps
        if ($application->ai_scored_at) {
            return;
        }

        $job = $application->jobPosting;

        if (!$job->ai_scoring_enabled) {
            return;
        }

        // Check credits using SubscriptionService
        $company = $job->company;
        $subscriptionService = app(\App\Services\SubscriptionService::class);
        $activeSub = $subscriptionService->getActiveSubscription($company);
        
        $limit = $subscriptionService->getLimit($company, 'monthly_ai_credits');
        $used = $subscriptionService->getFeatureUsage($company, 'monthly_ai_credits');
        
        if ($limit !== -1 && $used >= $limit) {
            $application->update(['ai_status' => 'failed']);
            Log::warning("Company {$company->id} has insufficient AI credits.");
            return;
        }

        $application->update(['ai_status' => 'processing']);

        $resumeTextParts = [
            $application->resume->location,
            $application->resume->summary,
            is_array($application->resume->experience) ? json_encode($application->resume->experience) : $application->resume->experience,
            is_array($application->resume->education) ? json_encode($application->resume->education) : $application->resume->education,
            is_array($application->resume->skills) ? implode(' ', $application->resume->skills) : $application->resume->skills,
            is_array($application->resume->projects) ? json_encode($application->resume->projects) : $application->resume->projects,
            is_array($application->resume->certifications) ? json_encode($application->resume->certifications) : $application->resume->certifications,
        ];
        $resumeText = implode("\n", array_filter($resumeTextParts));

        $result = $aiService->scoreCandidate($job->description, $resumeText, $application->cover_letter ?? '');

        if ($result) {
            DB::transaction(function () use ($application, $result, $subscriptionService, $company, $activeSub) {
                // Save Result
                $application->update([
                    'ai_score' => $result['score'] ?? null,
                    'ai_recommendation' => $result['recommendation'] ?? null,
                    'ai_summary' => $result['summary'] ?? null,
                    'ai_strengths' => $result['strengths'] ?? [],
                    'ai_concerns' => $result['concerns'] ?? [],
                    'ai_scored_at' => now(),
                    'ai_status' => 'completed',
                ]);

                // Deduct Dynamic Credits based on tokens
                $creditsDeducted = $result['credits_deducted'] ?? 1;
                $subscriptionService->incrementFeatureUsage($company, 'monthly_ai_credits', $creditsDeducted);

                // Log History
                CompanyCreditHistory::create([
                    'company_id' => $company->id,
                    'company_subscription_id' => $activeSub->id,
                    'ai_credits_used' => $creditsDeducted,
                ]);
            });
        } else {
            $application->update(['ai_status' => 'failed']);
        }
    }
}
