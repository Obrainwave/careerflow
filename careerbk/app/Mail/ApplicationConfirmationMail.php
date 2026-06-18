<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ApplicationConfirmationMail extends Mailable
{
    use Queueable, SerializesModels;

    public $user;
    public $jobPosting;
    public $company;
    public $loginUrl;

    public function __construct($user, $job, $company, $loginUrl)
    {
        $this->user = $user;
        $this->jobPosting = $job;
        $this->company = $company;
        $this->loginUrl = $loginUrl;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Your application to ' . ($this->company->name ?? 'the company') . ' — received',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.application-confirmation',
            with: [
                'candidate_name' => $this->user->name ?? 'Candidate',
                'company_name' => $this->company->name ?? '',
                'job_title' => $this->jobPosting->title ?? '',
                'login_url' => $this->loginUrl,
            ],
        );
    }
}
