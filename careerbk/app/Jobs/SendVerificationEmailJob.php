<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use App\Services\BrevoService;
use Illuminate\Support\Facades\Log;

class SendVerificationEmailJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $user;
    public $verificationCode;

    /**
     * Create a new job instance.
     */
    public function __construct($user, $verificationCode)
    {
        $this->user = $user;
        $this->verificationCode = $verificationCode;
    }

    /**
     * Execute the job.
     */
    public function handle(BrevoService $brevo): void
    {
        try {
            $htmlContent = view('emails.verify-email', [
                'otp' => $this->verificationCode,
                'user' => $this->user
            ])->render();

            $brevo->sendEmail(
                $this->user->email, 
                $this->user->name, 
                'Verify your CareerFlow Account', 
                $htmlContent
            );
        } catch (\Exception $e) {
            Log::error("Failed to send queued verification email to {$this->user->email}: " . $e->getMessage());
        }
    }
}
