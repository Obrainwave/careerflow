<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class SuspiciousViewActivityAlert extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public array $details
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Security Alert: Suspicious View Activity Detected',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.author.suspicious-view-alert',
            with: [
                'details' => $this->details,
            ],
        );
    }
}
