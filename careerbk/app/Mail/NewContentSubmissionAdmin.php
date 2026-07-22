<?php

namespace App\Mail;

use App\Models\ContentSubmission;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class NewContentSubmissionAdmin extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public ContentSubmission $submission
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'New Content Submission Pending Review',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.author.new-submission-admin',
            with: [
                'submission' => $this->submission,
            ],
        );
    }
}
