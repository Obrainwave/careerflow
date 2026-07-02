<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AdminCreatedEmployerMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public $user;
    public $companyName;
    public $tempPassword;

    /**
     * Create a new message instance.
     */
    public function __construct(User $user, $companyName, $tempPassword)
    {
        $this->user = $user;
        $this->companyName = $companyName;
        $this->tempPassword = $tempPassword;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Welcome to ' . config('app.name') . '! Your Employer Account is Ready.',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.admin-created-employer',
            with: [
                'user' => $this->user,
                'companyName' => $this->companyName,
                'tempPassword' => $this->tempPassword,
            ],
        );
    }
}
