<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ResumeReadyMail extends Mailable
{
    use Queueable, SerializesModels;

    public $userName;
    public $resumeTitle;
    public $downloadUrl;

    public function __construct($userName, $resumeTitle, $downloadUrl)
    {
        $this->userName = $userName;
        $this->resumeTitle = $resumeTitle;
        $this->downloadUrl = $downloadUrl;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Your AI Resume PDF is Ready for Download',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.resume-ready',
            with: [
                'user_name' => $this->userName,
                'resume_title' => $this->resumeTitle,
                'download_url' => $this->downloadUrl,
            ],
        );
    }
}
