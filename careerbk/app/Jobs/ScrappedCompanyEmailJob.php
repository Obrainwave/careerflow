<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use App\Mail\ScrappedCompanyEmail;
use Illuminate\Support\Facades\Log;

class ScrappedCompanyEmailJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $email;
    public $subjectLine;
    public $emailBody;

    /**
     * Create a new job instance.
     */
    public function __construct(string $email, string $subjectLine, string $emailBody)
    {
        $this->email = $email;
        $this->subjectLine = $subjectLine;
        $this->emailBody = $emailBody;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        try {
            Mail::to($this->email)->send(new ScrappedCompanyEmail($this->subjectLine, $this->emailBody));
        } catch (\Exception $e) {
            Log::error("Failed to send scrapped company email to {$this->email}: " . $e->getMessage());
            $this->fail($e);
        }
    }
}
