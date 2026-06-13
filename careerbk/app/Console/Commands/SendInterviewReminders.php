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
            ->where('scheduled_date', $targetStart->toDateString())
            ->whereBetween('scheduled_time', [$targetStart->toTimeString(), $targetEnd->toTimeString()])
            ->get();

        foreach ($interviews as $interview) {
            try {
                if ($interview->application->user && $interview->application->user->email) {
                    \Illuminate\Support\Facades\Mail::to($interview->application->user->email)
                        ->send(new \App\Mail\InterviewReminder($interview, 'candidate'));
                }
                foreach ($interview->interviewers as $interviewer) {
                    \Illuminate\Support\Facades\Mail::to($interviewer->email)
                        ->send(new \App\Mail\InterviewReminder($interview, 'interviewer'));
                }
                Log::info("Interview reminder sent for Interview ID: {$interview->id}");
            } catch (\Exception $e) {
                Log::error("Failed to send interview reminder for Interview ID: {$interview->id} - " . $e->getMessage());
            }
        }

        $this->info("Sent reminders for {$interviews->count()} interviews.");
    }
}
