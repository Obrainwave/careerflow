<?php

namespace App\Mail;

use App\Models\JobPosting;
use App\Models\Company;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AdminJobAlertMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public $jobPosting;
    public $company;

    /**
     * Create a new message instance.
     */
    public function __construct(JobPosting $job, Company $company)
    {
        $this->jobPosting = $job;
        $this->company = $company;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'New Job Pending Approval: ' . $this->jobPosting->title,
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.admin-job-alert',
            with: [
                'job' => $this->jobPosting,
                'company' => $this->company,
            ],
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, \Illuminate\Mail\Mailables\Attachment>
     */
    public function attachments(): array
    {
        return [];
    }
}
