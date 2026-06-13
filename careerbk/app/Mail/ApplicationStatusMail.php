<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ApplicationStatusMail extends Mailable
{
    use Queueable, SerializesModels;

    public $candidateName;
    public $employerName;
    public $jobTitle;
    public $stageName;

    public function __construct($candidateName, $employerName, $jobTitle, $stageName)
    {
        $this->candidateName = $candidateName;
        $this->employerName = $employerName;
        $this->jobTitle = $jobTitle;
        $this->stageName = $stageName;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Application Update: {$this->jobTitle}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.application-status',
            with: [
                'candidate_name' => $this->candidateName,
                'employer_name' => $this->employerName,
                'job_title' => $this->jobTitle,
                'stage_name' => $this->stageName,
            ],
        );
    }
}
