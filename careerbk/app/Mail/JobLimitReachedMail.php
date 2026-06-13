<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class JobLimitReachedMail extends Mailable
{
    use Queueable, SerializesModels;

    public $employerName;
    public $jobTitle;

    public function __construct($employerName, $jobTitle)
    {
        $this->employerName = $employerName;
        $this->jobTitle = $jobTitle;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Job Closed: Applicant Limit Reached",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.job-limit-reached',
            with: [
                'employer_name' => $this->employerName,
                'job_title' => $this->jobTitle,
            ],
        );
    }
}
