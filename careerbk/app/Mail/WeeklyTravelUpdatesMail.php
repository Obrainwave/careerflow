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

class WeeklyTravelUpdatesMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public User $user;
    public Collection $destinations;

    public function __construct(User $user, Collection $destinations)
    {
        $this->user = $user;
        $this->destinations = $destinations;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'This Week\'s Career Path & Travel Destinations — ' . config('app.name'),
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.weekly-travel-updates',
            with: [
                'user'         => $this->user,
                'destinations' => $this->destinations,
                'settingsUrl'  => config('app.frontend_url') . '/candidate/settings',
            ],
        );
    }
}
