<?php

namespace App\Notifications;

use App\Models\JobApplication;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ApplicationStageUpdated extends Notification implements ShouldQueue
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
        return ['database'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $jobTitle = $this->application->jobPosting->title;
        $companyName = $this->application->jobPosting->company->name;
        $stage = ucfirst($this->application->stage);

        return (new MailMessage)
            ->subject("Update on your application for $jobTitle")
            ->greeting("Hello {$notifiable->name},")
            ->line("Your application status for the position of **$jobTitle** at **$companyName** has been updated.")
            ->line("Current Status: **$stage**")
            ->action('View Application', url(config('app.frontend_url') . '/candidate/applications'))
            ->line('Thank you for using CareerFlow!');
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
            'company_name' => $this->application->jobPosting->company->name,
            'stage' => $this->application->stage,
            'message' => "Your application for {$this->application->jobPosting->title} is now: {$this->application->stage}",
        ];
    }
}
