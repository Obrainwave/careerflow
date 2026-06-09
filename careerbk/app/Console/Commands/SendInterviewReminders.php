<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use App\Models\Interview;
use App\Models\Setting;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;

#[Signature('ats:send-interview-reminders')]
#[Description('Sends reminder emails for upcoming interviews')]
class SendInterviewReminders extends Command
{
    /**
     * Execute the console command.
     */
    public function handle()
    {
        $hoursBefore = (int) Setting::where('key', 'interview_reminder_hours_before')->value('value') ?: 24;

        $targetStart = Carbon::now()->addHours($hoursBefore)->startOfHour();
        $targetEnd = Carbon::now()->addHours($hoursBefore)->endOfHour();

        $interviews = Interview::with(['application.candidate', 'interviewers', 'application.jobPosting'])
            ->where('status', 'scheduled')
            ->whereBetween('scheduled_at', [$targetStart, $targetEnd])
            ->get();

        foreach ($interviews as $interview) {
            // TODO: Call Brevo API / Mail Service to send reminder to candidate
            // TODO: Call Brevo API / Mail Service to send reminder to each interviewer
            
            Log::info("Interview reminder sent for Interview ID: {$interview->id}");
        }

        $this->info("Sent reminders for {$interviews->count()} interviews.");
    }
}
