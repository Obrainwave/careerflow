<?php

namespace App\Notifications;

use App\Models\JobApplication;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ApplicationStageUpdated extends Notification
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
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $stageName = $this->application->stage ? ucfirst($this->application->stage->name) : 'Updated';
        
        return [
            'application_id' => $this->application->id,
            'job_title' => $this->application->jobPosting->title,
            'company_name' => $this->application->jobPosting->company->name,
            'stage' => $stageName,
            'message' => "Your application for {$this->application->jobPosting->title} is now: {$stageName}",
        ];
    }
}
