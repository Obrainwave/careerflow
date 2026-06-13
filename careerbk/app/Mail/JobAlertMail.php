<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class JobAlertMail extends Mailable
{
    use Queueable, SerializesModels;

    public $alert;
    public $jobs;

    public function __construct($alert, $jobs)
    {
        $this->alert = $alert;
        $this->jobs = $jobs;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'New Job Matches for you!',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.job-alert',
            with: [
                'alert' => $this->alert,
                'jobs' => $this->jobs,
            ],
        );
    }
}
