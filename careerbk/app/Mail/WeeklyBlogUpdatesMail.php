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

class WeeklyBlogUpdatesMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public User $user;
    public Collection $posts;
    public string $settingsPath;

    public function __construct(User $user, Collection $posts)
    {
        $this->user = $user;
        $this->posts = $posts;
        // Employers and candidates go to different settings pages
        $this->settingsPath = $user->isCompany()
            ? config('app.frontend_url') . '/company/settings'
            : config('app.frontend_url') . '/candidate/settings';
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Weekly Career Reads — Latest from the ' . config('app.name') . ' Blog',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.weekly-blog-updates',
            with: [
                'user'        => $this->user,
                'posts'       => $this->posts,
                'settingsUrl' => $this->settingsPath,
            ],
        );
    }
}
