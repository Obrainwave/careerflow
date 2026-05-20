<?php

namespace App\Notifications;

use App\Models\JobApplication;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class NewApplicationReceived extends Notification implements ShouldQueue
{
    use Queueable;

    protected $application;

    /**
     * Create a new notification instance.
     */
    public function __construct(JobApplication $application)
    {
        $this->application = $application;
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail', 'database'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $jobTitle = $this->application->jobPosting->title;
        $candidateName = $this->application->user->name;

        return (new MailMessage)
            ->subject("New Application Received: $jobTitle")
            ->greeting("Hello,")
            ->line("You have received a new application for the position of **$jobTitle**.")
            ->line("Candidate: **$candidateName**")
            ->action('Review Applicant', url(config('app.frontend_url') . "/company/jobs/{$this->application->job_posting_id}/applications"))
            ->line('Manage your pipeline on the CareerFlow Employer Dashboard.');
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'application_id' => $this->application->id,
            'job_title' => $this->application->jobPosting->title,
            'candidate_name' => $this->application->user->name,
            'message' => "New application received from {$this->application->user->name} for {$this->application->jobPosting->title}",
        ];
    }
}
