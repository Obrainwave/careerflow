<?php

namespace App\Mail;

use App\Models\User;
use App\Models\JobPosting;
use App\Models\BlogPost;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class WelcomeMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public $user;
    public $company;
    public $jobs = [];
    public $blogs = [];

    /**
     * Create a new message instance.
     */
    public function __construct(User $user, $company = null)
    {
        $this->user = $user;
        $this->company = $company;

        if ($this->user->isUser()) { // Candidate
            // Get 5 latest active jobs
            $this->jobs = JobPosting::where('is_active', true)
                ->orderBy('created_at', 'desc')
                ->take(5)
                ->get();
            
            // Get 5 latest published blog posts
            $this->blogs = BlogPost::orderBy('created_at', 'desc')
                ->take(5)
                ->get();
        }
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Welcome to ' . config('app.name') . '!',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        $view = 'emails.welcome-user'; // fallback
        
        if ($this->user->isCompany()) {
            $view = 'emails.welcome-employer';
        } elseif ($this->user->isInterviewer()) {
            $view = 'emails.welcome-interviewer';
        } elseif ($this->user->isUser()) {
            $view = 'emails.welcome-candidate';
        }

        return new Content(
            view: $view,
            with: [
                'user' => $this->user,
                'company' => $this->company,
                'jobs' => $this->jobs,
                'blogs' => $this->blogs,
            ],
        );
    }
}
