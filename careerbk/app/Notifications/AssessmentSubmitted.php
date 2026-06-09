<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;
use App\Models\CandidateAttempt;

class AssessmentSubmitted extends Notification
{
    use Queueable;

    protected $attempt;

    /**
     * Create a new notification instance.
     */
    public function __construct(CandidateAttempt $attempt)
    {
        $this->attempt = $attempt;
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $candidateName = $this->attempt->application->user->name ?? 'A candidate';
        $assessmentTitle = $this->attempt->assessment->title ?? 'an assessment';
        $jobTitle = $this->attempt->application->jobPosting->title ?? 'a job';

        return [
            'type' => 'assessment_submitted',
            'attempt_id' => $this->attempt->id,
            'application_id' => $this->attempt->application_id,
            'job_id' => $this->attempt->application->job_posting_id,
            'message' => "{$candidateName} has submitted {$assessmentTitle} for {$jobTitle}.",
        ];
    }
}
