<?php

namespace App\Services;

use App\Models\JobApplication;
use App\Models\PipelineStage;
use App\Notifications\ApplicationStageUpdated;
use Illuminate\Support\Facades\Log;

class NotificationService
{
    protected $brevo;

    public function __construct(BrevoService $brevo)
    {
        $this->brevo = $brevo;
    }

    /**
     * Handle Brevo Email notification and in-app alerts with spam protection.
     */
    public function notifyCandidateOfStageUpdate(JobApplication $application)
    {
        // 1. Abuse Control: Don't notify if the stage is the same as the last notified one
        if ((string)$application->last_notified_stage === (string)$application->pipeline_stage_id) {
            return;
        }

        // 2. Cooldown Control: Don't notify if we notified within the last 5 minutes 
        // (prevents flip-flopping spam while employer is deciding)
        if ($application->last_notified_at && $application->last_notified_at->diffInMinutes(now()) < 5) {
            return;
        }

        try {
            $user = $application->user;
            $job = $application->jobPosting;
            $company = $job->company;
            
            $stage = PipelineStage::with('assessment')->find($application->pipeline_stage_id);
            $stageName = $stage ? $stage->name : 'Updated';
            
            $settings = $user->settings;
            $prefs = $settings->preferences ?? [];
            $receiveEmployerEmails = (bool) ($prefs['receive_employer_emails'] ?? true);

            if ($receiveEmployerEmails) {
                // If there is an assessment attached to this stage, send the assessment email
                if ($stage && $stage->assessment) {
                    $htmlContent = view('emails.assessment-assigned', [
                        'candidate_name' => $user->name,
                        'job_title' => $job->title,
                        'company_name' => $company->name,
                        'assessment_title' => $stage->assessment->title,
                        'assessment_url' => config('app.frontend_url') . '/candidate/applications/' . $application->id . '/assessment'
                    ])->render();

                    $this->brevo->sendEmail(
                        $user->email, 
                        $user->name, 
                        "Assessment Assigned: {$job->title}", 
                        $htmlContent
                    );
                } else {
                    // Otherwise send normal stage update email
                    $htmlContent = view('emails.application-status', [
                        'user_name' => $user->name,
                        'job_title' => $job->title,
                        'company_name' => $company->name,
                        'stage' => $stageName,
                        'login_url' => config('app.frontend_url') . '/candidate/applications'
                    ])->render();

                    $this->brevo->sendEmail(
                        $user->email, 
                        $user->name, 
                        "Update on your application for {$job->title}", 
                        $htmlContent
                    );
                }
            }

            // Update tracking info
            $application->update([
                'last_notified_stage' => (string)$application->pipeline_stage_id,
                'last_notified_at' => now()
            ]);

            // Database notification (for in-app alerts)
            $user->notify(new ApplicationStageUpdated($application));
        } catch (\Exception $e) {
            Log::error("Failed to send stage update email to {$application->user->email}: " . $e->getMessage());
        }
    }
}
