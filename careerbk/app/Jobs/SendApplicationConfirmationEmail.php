<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use App\Mail\ApplicationConfirmationMail;

class SendApplicationConfirmationEmail implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $tries = 3;
    public $backoff = 60;

    public function __construct(protected $user, protected $jobPosting, protected $company, protected $loginUrl)
    {
    }

    public function handle(): void
    {
        try {
            Mail::to($this->user->email)->send(new ApplicationConfirmationMail($this->user, $this->jobPosting, $this->company, $this->loginUrl));
            Log::info("Application confirmation email sent to {$this->user->email}");
        } catch (\Exception $e) {
            Log::error("Failed to send application confirmation email to {$this->user->email}: " . $e->getMessage());
            throw $e;
        }
    }
}
