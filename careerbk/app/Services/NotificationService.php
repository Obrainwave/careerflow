<?php

namespace App\Services;

use App\Models\JobApplication;
use App\Models\PipelineStage;
use App\Notifications\ApplicationStageUpdated;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use App\Mail\AssessmentAssignedMail;
use App\Mail\ApplicationStatusMail;
use App\Mail\OfferResponseMail;

class NotificationService
{
    public function __construct()
    {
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
                    $link = config('app.frontend_url') . '/candidate/applications/' . $application->id . '/assessment';

                    Mail::to($user->email)->queue(new AssessmentAssignedMail(
                        $user->name,
                        $company->name,
                        $job->title,
                        $stage->assessment->title,
                        $link
                    ));

                    // Timeline: Assessment assigned
                    try {
                        app(\App\Services\TimelineService::class)->log(
                            $application->id,
                            'assessment_assigned',
                            [
                                'assessment_id' => $stage->assessment->id,
                                'assessment_title' => $stage->assessment->title
                            ],
                            null // system action since it's driven by a stage change
                        );
                    } catch (\Exception $te) {
                        Log::warning('Timeline log failed (assessment_assigned): ' . $te->getMessage());
                    }
                } else {
                    // Otherwise send normal stage update email
                    Mail::to($user->email)->queue(new ApplicationStatusMail(
                        $user->name,
                        $company->name,
                        $job->title,
                        $stageName
                    ));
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

    /**
     * Send email to candidate when an offer is issued.
     */
    public function sendOfferIssuedEmail(JobApplication $application, \App\Models\OfferLetter $offer)
    {
        try {
            $user = $application->user;
            
            \Illuminate\Support\Facades\Mail::to($user->email)->send(
                new \App\Mail\OfferIssuedMail($application, $offer)
            );
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error("Failed to send offer issued email to {$application->user->email}: " . $e->getMessage());
        }
    }

    /**
     * Send email to employer when candidate responds to offer.
     */
    public function sendOfferResponseEmail(JobApplication $application, \App\Models\OfferLetter $offer)
    {
        try {
            $user = $application->user;
            $job = $application->jobPosting;
            $company = $job->company;
            $employer = $offer->issuer ?? $company->user; // Fallback to company owner if issuer is not set
            $employerEmail = $employer ? $employer->email : null;
            $employerName = $employer ? $employer->name : 'Employer';

            if ($employerEmail) {
                $statusText = ucfirst($offer->status); // 'accepted' or 'rejected'

                Mail::to($employerEmail)->queue(new OfferResponseMail(
                    $employerName,
                    $user->name,
                    $job->title,
                    $statusText
                ));
            }
        } catch (\Exception $e) {
            Log::error("Failed to send offer response email for application {$application->id}: " . $e->getMessage());
        }
    }
}
