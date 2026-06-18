<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class SponsoredJobBlastMail extends Mailable
{
    use Queueable, SerializesModels;

    public $candidate;
    public $jobPosting;

    public function __construct($candidate, $job)
    {
        $this->candidate = $candidate;
        $this->jobPosting = $job;
    }

    public function envelope(): Envelope
    {
        $companyName = $this->jobPosting->company->name ?? 'N/A';
        return new Envelope(
            subject: "Sponsored Match: {$this->jobPosting->title} at {$companyName}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.sponsored-job',
            with: [
                'candidate' => $this->candidate,
                'job' => $this->jobPosting,
            ],
        );
    }
}
