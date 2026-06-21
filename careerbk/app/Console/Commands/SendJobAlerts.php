<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use App\Models\User;
use App\Models\JobAlert;
use App\Models\JobPosting;
use App\Mail\JobAlertMail;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

#[Signature('careerflow:send-job-alerts')]
#[Description('Send new job post alert emails to candidates who have opted in to the new_job_post_alert preference')]
class SendJobAlerts extends Command
{
    public function handle(): void
    {
        // Fetch all active, non-suspended candidates
        $candidates = User::where('account', 1)
            ->whereNull('suspended_at')
            ->get();

        $sent = 0;
        $skipped = 0;

        foreach ($candidates as $user) {
            // Check new_job_post_alert preference — off by default, only send if user opted in
            $prefs = $user->settings->preferences ?? [];
            $wantsAlert = $prefs['new_job_post_alert'] ?? false;

            if (!$wantsAlert) {
                $skipped++;
                continue;
            }

            // Determine the cutoff: since this runs daily, we look at the last 24 hours.
            // If the user has a JobAlert row, use its last_sent_at for tighter tracking.
            $jobAlert = JobAlert::where('is_active', true)
                ->where(function ($q) use ($user) {
                    $q->where('user_id', $user->id)
                      ->orWhere('email', $user->email);
                })
                ->first();

            $cutoff = $jobAlert?->last_sent_at ?? now()->subDay();

            // Build the job query
            $query = JobPosting::where('is_active', true)
                ->where('created_at', '>', $cutoff)
                ->orderBy('created_at', 'desc');

            // Personalise with their JobAlert criteria if they have one
            if ($jobAlert) {
                if ($jobAlert->category_id) {
                    $query->where('category_id', $jobAlert->category_id);
                }
                if ($jobAlert->location) {
                    $query->whereRaw("salary_metadata->>'location' ILIKE ?", ["%{$jobAlert->location}%"]);
                }
                if ($jobAlert->keywords) {
                    $query->where(function ($q) use ($jobAlert) {
                        $q->where('title', 'ILIKE', "%{$jobAlert->keywords}%")
                          ->orWhere('description', 'ILIKE', "%{$jobAlert->keywords}%");
                    });
                }
            }

            $jobs = $query->limit(5)->get();

            // If personalized search returned nothing, fall back to latest platform-wide jobs
            if ($jobs->isEmpty() && $jobAlert) {
                $jobs = JobPosting::where('is_active', true)
                    ->where('created_at', '>', $cutoff)
                    ->orderBy('created_at', 'desc')
                    ->limit(5)
                    ->get();
            }

            if ($jobs->isEmpty()) {
                // No new jobs posted since last alert — nothing to send
                continue;
            }

            // Use the JobAlert model as the "alert" object so the existing template works.
            // If no JobAlert exists, create a lightweight stdClass stub.
            $alertObject = $jobAlert ?? (object) [
                'email'    => $user->email,
                'keywords' => null,
                'location' => null,
            ];

            try {
                Mail::to($user->email)->queue(new JobAlertMail($alertObject, $jobs));

                // Update last_sent_at on the JobAlert row if it exists
                if ($jobAlert) {
                    $jobAlert->update(['last_sent_at' => now()]);
                }

                $sent++;
                Log::info("New job post alert sent to {$user->email}");
            } catch (\Exception $e) {
                Log::error("Failed to send new job post alert to {$user->email}: " . $e->getMessage());
            }
        }

        $this->info("New job post alerts: {$sent} sent, {$skipped} skipped (opted out or no new jobs).");
    }
}
