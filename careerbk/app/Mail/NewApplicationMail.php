<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class NewApplicationMail extends Mailable
{
    use Queueable, SerializesModels;

    public $candidateName;
    public $jobTitle;
    public $employerName;
    public $url;

    public function __construct($employerName, $jobTitle, $candidateName, $url)
    {
        $this->employerName = $employerName;
        $this->jobTitle = $jobTitle;
        $this->candidateName = $candidateName;
        $this->url = $url;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Application Received: ' . $this->jobTitle,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.new-application',
            with: [
                'employer_name' => $this->employerName,
                'job_title' => $this->jobTitle,
                'candidate_name' => $this->candidateName,
                'url' => $this->url,
            ],
        );
    }
}
