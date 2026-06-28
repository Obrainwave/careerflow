<?php

namespace App\Jobs;

use App\Models\JobPosting;
use App\Mail\NewJobPostFollowerAlertMail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

class SendNewJobPostFollowerAlertsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $tries = 3;
    public $backoff = 60;

    public function __construct(protected JobPosting $jobPosting)
    {
    }

    public function handle(): void
    {
        try {
            $job = $this->jobPosting->load(['company.followers']);
            if (!$job->company) {
                return;
            }

            $followers = $job->company->followers;
            if ($followers->isEmpty()) {
                return;
            }

            Log::info("Dispatching new job follower alerts for job #{$job->id} ({$job->title}) to {$followers->count()} followers.");

            foreach ($followers as $follower) {
                try {
                    Mail::to($follower->email)->send(new NewJobPostFollowerAlertMail($job, $follower));
                } catch (\Exception $e) {
                    Log::error("Failed to send job alert email to follower #{$follower->id} ({$follower->email}): " . $e->getMessage());
                }
            }
        } catch (\Exception $e) {
            Log::error("Failed executing SendNewJobPostFollowerAlertsJob for job #{$this->jobPosting->id}: " . $e->getMessage());
            throw $e;
        }
    }
}
