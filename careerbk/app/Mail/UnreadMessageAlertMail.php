<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class UnreadMessageAlertMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public $user;
    public $threads;

    /**
     * Create a new message instance.
     *
     * @param  object  $user    The recipient user model
     * @param  array   $threads Array of ['sender_name', 'job_title', 'unread_count', 'chat_url']
     */
    public function __construct($user, array $threads)
    {
        $this->user    = $user;
        $this->threads = $threads;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'You have unread messages on CareerFlow',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.unread-message-alert',
            with: [
                'user'    => $this->user,
                'threads' => $this->threads,
            ],
        );
    }
}
