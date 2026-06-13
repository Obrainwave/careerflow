<?php

namespace App\Mail;

use App\Models\JobApplication;
use App\Models\OfferLetter;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Support\Facades\Storage;

class OfferIssuedMail extends Mailable
{
    use Queueable, SerializesModels;

    public $application;
    public $offer;

    /**
     * Create a new message instance.
     */
    public function __construct(JobApplication $application, OfferLetter $offer)
    {
        $this->application = $application;
        $this->offer = $offer;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $jobTitle = $this->application->jobPosting->title;
        $companyName = $this->application->jobPosting->company->name;

        return new Envelope(
            subject: "You Have an Offer: {$jobTitle} at {$companyName}",
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.offer-issued',
            with: [
                'candidate_name' => $this->application->user->name,
                'job_title' => $this->application->jobPosting->title,
                'company_name' => $this->application->jobPosting->company->name,
                'url' => config('app.frontend_url') . '/candidate/applications/' . $this->application->id . '/offer',
            ]
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, \Illuminate\Mail\Mailables\Attachment>
     */
    public function attachments(): array
    {
        $attachments = [];

        if ($this->offer->pdf_path) {
            $disk = config('filesystems.default');
            if (Storage::disk($disk)->exists($this->offer->pdf_path)) {
                $attachments[] = Attachment::fromStorageDisk($disk, $this->offer->pdf_path)
                    ->as('Offer_Letter.pdf')
                    ->withMime('application/pdf');
            }
        }

        return $attachments;
    }
}
