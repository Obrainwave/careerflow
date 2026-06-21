<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use App\Models\User;
use App\Models\JobAlert;
use App\Models\JobPosting;
use App\Mail\WeeklyJobUpdatesMail;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

#[Signature('alerts:weekly-job-updates')]
#[Description('Send weekly job digest emails to candidates who have opted in')]
class SendWeeklyJobUpdates extends Command
{
    public function handle(): void
    {
        $candidates = User::where('account', 1)
            ->whereNull('suspended_at')
            ->get();

        $sent = 0;
        $skipped = 0;

        foreach ($candidates as $user) {
            // Check weekly_job_updates_alert preference (on by default)
            $prefs = $user->settings->preferences ?? [];
            if (array_key_exists('weekly_job_updates_alert', $prefs) && !$prefs['weekly_job_updates_alert']) {
                $skipped++;
                continue;
            }

            // Spam guard: only send once every 6 days
            if (
                $user->last_weekly_digest_sent_at &&
                $user->last_weekly_digest_sent_at->diffInDays(now()) < 6
            ) {
                $skipped++;
                continue;
            }

            // Try to personalise: find their active JobAlert
            $jobAlert = JobAlert::where('is_active', true)
                ->where(function ($q) use ($user) {
                    $q->where('user_id', $user->id)
                      ->orWhere('email', $user->email);
                })
                ->first();

            $personalized = false;

            if ($jobAlert) {
                // Build personalised query from their alert preferences
                $query = JobPosting::where('is_active', true)
                    ->orderBy('created_at', 'desc');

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

                $jobs = $query->limit(8)->get();
                $personalized = $jobs->isNotEmpty();
            }

            // Fall back to platform-wide latest jobs
            if (!isset($jobs) || $jobs->isEmpty()) {
                $jobs = JobPosting::where('is_active', true)
                    ->orderBy('created_at', 'desc')
                    ->limit(8)
                    ->get();
            }

            if ($jobs->isEmpty()) {
                $this->info("No jobs found to send to {$user->email}, skipping.");
                continue;
            }

            try {
                Mail::to($user->email)->queue(new WeeklyJobUpdatesMail($user, $jobs, $personalized));
                $user->update(['last_weekly_digest_sent_at' => now()]);
                $sent++;
                Log::info("Weekly job digest sent to {$user->email}" . ($personalized ? ' (personalized)' : ' (platform-wide)'));
            } catch (\Exception $e) {
                Log::error("Failed to send weekly job digest to {$user->email}: " . $e->getMessage());
            }
        }

        $this->info("Weekly job digest: {$sent} sent, {$skipped} skipped.");
    }
}
