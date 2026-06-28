<?php

namespace App\Mail;

use App\Models\JobPosting;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class NewJobPostFollowerAlertMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public $job;
    public $user;

    public function __construct(JobPosting $job, User $user)
    {
        $this->job = $job;
        $this->user = $user;
    }

    public function envelope(): Envelope
    {
        $companyName = $this->job->company->name ?? 'A company you follow';
        return new Envelope(
            subject: "New Job Opening at {$companyName}: {$this->job->title}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.new-job-follower-alert',
            with: [
                'job'  => $this->job,
                'user' => $this->user,
            ],
        );
    }
}
