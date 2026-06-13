<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AdminAdvertRequestMail extends Mailable
{
    use Queueable, SerializesModels;

    public $advertRequest;
    public $frontendUrl;

    public function __construct($advertRequest, $frontendUrl)
    {
        $this->advertRequest = $advertRequest;
        $this->frontendUrl = $frontendUrl;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'New Advertisement Inquiry: ' . $this->advertRequest->name,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.admin.advert-request',
            with: [
                'advertRequest' => $this->advertRequest,
                'frontendUrl' => $this->frontendUrl,
            ],
        );
    }
}
