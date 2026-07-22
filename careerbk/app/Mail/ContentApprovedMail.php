<?php

namespace App\Mail;

use App\Models\BlogPost;
use App\Models\ContentSubmission;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ContentApprovedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public ContentSubmission $submission,
        public BlogPost $blogPost
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Your Content Submission was Approved!',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.author.content-approved',
            with: [
                'submission' => $this->submission,
                'blogPost' => $this->blogPost,
            ],
        );
    }
}
