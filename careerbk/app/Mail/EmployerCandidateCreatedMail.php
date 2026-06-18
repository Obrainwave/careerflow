<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class EmployerCandidateCreatedMail extends Mailable
{
    use Queueable, SerializesModels;

    public $user;
    public $password;
    public $jobPosting;
    public $company;

    public function __construct($user, $password, $job, $company)
    {
        $this->user = $user;
        $this->password = $password;
        $this->jobPosting = $job;
        $this->company = $company;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'You have been added to a job pipeline',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.employer-candidate-created',
            with: [
                'user' => $this->user,
                'password' => $this->password,
                'job' => $this->jobPosting,
                'company' => $this->company,
            ],
        );
    }
}
