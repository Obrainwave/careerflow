<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use App\Models\JobAlert;
use App\Models\JobPosting;
use Illuminate\Support\Facades\Mail;
use App\Mail\JobAlertMail;

#[Signature('careerflow:send-job-alerts')]
#[Description('Send automated job match digests to users')]
class SendJobAlerts extends Command
{
    public function handle()
    {
        $alerts = JobAlert::where('is_active', true)
            ->where(function ($query) {
                $query->whereNull('last_sent_at')
                    ->orWhere('last_sent_at', '<=', now()->subDay()); // Simple daily for now
            })->get();

        /** @var JobAlert $alert */
        foreach ($alerts as $alert) {
            $query = JobPosting::where('is_active', true)
                ->where('created_at', '>', $alert->last_sent_at ?? now()->subDays(7));

            if ($alert->category_id) {
                $query->where('category_id', $alert->category_id);
            }

            if ($alert->location) {
                $query->whereRaw("salary_metadata->>'location' ILIKE ?", ["%{$alert->location}%"]);
            }

            if ($alert->keywords) {
                $query->where(function ($q) use ($alert) {
                    $q->where('title', 'ILIKE', "%{$alert->keywords}%")
                      ->orWhere('description', 'ILIKE', "%{$alert->keywords}%");
                });
            }

            $jobs = $query->limit(5)->get();

            if ($jobs->isNotEmpty()) {
                Mail::to($alert->email)->send(new JobAlertMail($alert, $jobs));
                
                $alert->update(['last_sent_at' => now()]);
            }
        }

        $this->info('Job alerts processed.');
    }
}
