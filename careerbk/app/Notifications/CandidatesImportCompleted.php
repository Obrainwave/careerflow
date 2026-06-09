<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class CandidatesImportCompleted extends Notification
{
    use Queueable;

    protected $jobPosting;
    protected $importedCount;
    protected $existedCount;

    /**
     * Create a new notification instance.
     */
    public function __construct($jobPosting, $importedCount, $existedCount)
    {
        $this->jobPosting = $jobPosting;
        $this->importedCount = $importedCount;
        $this->existedCount = $existedCount;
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
        return [
            'job_id'  => $this->jobPosting->id,
            'title'   => 'Import Completed',
            'message' => "Successfully imported {$this->importedCount} new candidate(s) and updated {$this->existedCount} existing candidate(s) for your job '{$this->jobPosting->title}'.",
        ];
    }
}
