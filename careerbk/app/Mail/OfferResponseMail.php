<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class OfferResponseMail extends Mailable
{
    use Queueable, SerializesModels;

    public $employerName;
    public $candidateName;
    public $jobTitle;
    public $statusText;

    public function __construct($employerName, $candidateName, $jobTitle, $statusText)
    {
        $this->employerName = $employerName;
        $this->candidateName = $candidateName;
        $this->jobTitle = $jobTitle;
        $this->statusText = $statusText;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Offer {$this->statusText}: {$this->candidateName} for {$this->jobTitle}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.offer-response',
            with: [
                'employer_name' => $this->employerName,
                'candidate_name' => $this->candidateName,
                'job_title' => $this->jobTitle,
                'status_text' => $this->statusText,
            ],
        );
    }
}
