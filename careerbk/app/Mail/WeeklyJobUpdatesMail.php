<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Collection;

class WeeklyJobUpdatesMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public User $user;
    public Collection $jobs;
    public bool $personalized;

    public function __construct(User $user, Collection $jobs, bool $personalized = false)
    {
        $this->user = $user;
        $this->jobs = $jobs;
        $this->personalized = $personalized;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Your Weekly Job Digest — ' . config('app.name'),
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.weekly-job-updates',
            with: [
                'user'        => $this->user,
                'jobs'        => $this->jobs,
                'personalized' => $this->personalized,
                'settingsUrl' => config('app.frontend_url') . '/candidate/settings',
            ],
        );
    }
}
