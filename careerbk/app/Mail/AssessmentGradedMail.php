<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AssessmentGradedMail extends Mailable
{
    use Queueable, SerializesModels;

    public $employerName;
    public $candidateName;
    public $jobTitle;
    public $score;
    public $assessmentTitle;
    public $requiresManualGrading;
    public $reviewUrl;

    public function __construct($employerName, $candidateName, $jobTitle, $assessmentTitle, $score, $requiresManualGrading, $reviewUrl)
    {
        $this->employerName = $employerName;
        $this->candidateName = $candidateName;
        $this->jobTitle = $jobTitle;
        $this->assessmentTitle = $assessmentTitle;
        $this->score = $score;
        $this->requiresManualGrading = $requiresManualGrading;
        $this->reviewUrl = $reviewUrl;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Assessment Graded: {$this->candidateName} for {$this->jobTitle}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.assessment-submitted',
            with: [
                'employer_name' => $this->employerName,
                'candidate_name' => $this->candidateName,
                'job_title' => $this->jobTitle,
                'assessment_title' => $this->assessmentTitle,
                'score' => $this->score,
                'requires_manual_grading' => $this->requiresManualGrading,
                'review_url' => $this->reviewUrl,
            ],
        );
    }
}
