<?php

namespace App\Mail;

use App\Models\Company;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Collection;

class SourcedJobCandidateReportMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public $company;
    public $jobsWithApplicants;
    public $claimUrl;
    public $unsubscribeUrl;

    /**
     * Create a new message instance.
     */
    public function __construct(Company $company, Collection $jobsWithApplicants, string $claimUrl, string $unsubscribeUrl)
    {
        $this->company = $company;
        $this->jobsWithApplicants = $jobsWithApplicants;
        $this->claimUrl = $claimUrl;
        $this->unsubscribeUrl = $unsubscribeUrl;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Candidate applications received for {$this->company->name} — View your report",
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.sourced-job-candidate-report',
            with: [
                'company' => $this->company,
                'jobsWithApplicants' => $this->jobsWithApplicants,
                'claimUrl' => $this->claimUrl,
                'unsubscribeUrl' => $this->unsubscribeUrl,
            ],
        );
    }
}
