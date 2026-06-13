<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AssessmentAssignedMail extends Mailable
{
    use Queueable, SerializesModels;

    public $candidateName;
    public $employerName;
    public $jobTitle;
    public $assessmentTitle;
    public $link;

    public function __construct($candidateName, $employerName, $jobTitle, $assessmentTitle, $link)
    {
        $this->candidateName = $candidateName;
        $this->employerName = $employerName;
        $this->jobTitle = $jobTitle;
        $this->assessmentTitle = $assessmentTitle;
        $this->link = $link;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Assessment Assigned for {$this->jobTitle}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.assessment-assigned',
            with: [
                'candidate_name' => $this->candidateName,
                'employer_name' => $this->employerName,
                'job_title' => $this->jobTitle,
                'assessment_title' => $this->assessmentTitle,
                'link' => $this->link,
            ],
        );
    }
}
