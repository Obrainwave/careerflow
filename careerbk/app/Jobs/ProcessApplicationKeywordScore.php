<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use App\Models\JobApplication;
use App\Services\KeywordScoringService;
use Illuminate\Support\Facades\Log;

class ProcessApplicationKeywordScore implements ShouldQueue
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
    public function handle(KeywordScoringService $scoringService): void
    {
        try {
            $application = JobApplication::with(['resume', 'jobPosting'])->find($this->applicationId);

            if (!$application || !$application->resume || !$application->jobPosting) {
                return;
            }

            $job = $application->jobPosting;

            // Calculate score
            $result = $scoringService->calculateScore($application->resume, $job);

            // Update application
            $application->update([
                'keyword_score' => $result['score'],
                'keyword_matched' => $result['matched'],
                'keyword_missing' => $result['missing'],
            ]);

        } catch (\Exception $e) {
            Log::error("Failed to process keyword score for application #{$this->applicationId}: " . $e->getMessage());
        }
    }
}
