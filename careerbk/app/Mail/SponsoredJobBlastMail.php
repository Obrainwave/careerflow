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
    public $job;

    public function __construct($candidate, $job)
    {
        $this->candidate = $candidate;
        $this->job = $job;
    }

    public function envelope(): Envelope
    {
        $companyName = $this->job->company->name ?? 'N/A';
        return new Envelope(
            subject: "Sponsored Match: {$this->job->title} at {$companyName}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.sponsored-job',
            with: [
                'candidate' => $this->candidate,
                'job' => $this->job,
            ],
        );
    }
}
