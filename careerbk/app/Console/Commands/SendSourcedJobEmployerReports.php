<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use App\Models\Company;
use App\Models\JobPosting;
use App\Mail\SourcedJobCandidateReportMail;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

#[Signature('employers:send-sourced-reports')]
#[Description('Send candidate reports to companies for admin-sourced jobs that have applicants.')]
class SendSourcedJobEmployerReports extends Command
{
    public function handle(): void
    {
        // 1. Find companies that have at least one sourced job with no report sent,
        // are not unsubscribed, and have contact email.
        $companies = Company::whereNull('employer_report_unsubscribed_at')
            ->whereNotNull('contact_email')
            ->whereHas('jobPostings', function ($query) {
                $query->where('is_sourced_job', true)
                    ->whereNull('last_employer_report_sent_at');
            })
            ->with([
                'jobPostings' => function ($query) {
                    $query->where('is_sourced_job', true)
                        ->with([
                            'applications.user' => function ($q) {
                                $q->select('id', 'name');
                            },
                            'applications.resume' => function ($q) {
                                $q->select('id', 'summary');
                            }
                        ]);
                }
            ])
            ->get();

        $sentCount = 0;
        $skippedCount = 0;

        foreach ($companies as $company) {
            $jobsWithApplicants = collect();
            $totalApplicants = 0;

            foreach ($company->jobPostings as $job) {
                $applicationCount = $job->applications->count();
                if ($applicationCount > 0) {
                    $jobsWithApplicants->push($job);
                    $totalApplicants += $applicationCount;
                }
            }

            // Only send if there are at least 2 applicants across their jobs
            if ($totalApplicants < 2) {
                $skippedCount++;
                continue;
            }

            try {
                // Generate token
                $token = Str::random(64);
                $company->update([
                    'employer_claim_token' => $token,
                    'employer_claim_token_expires_at' => now()->addDays(30),
                ]);

                $claimUrl = config('app.frontend_url') . '/register/claim/' . $token;
                $unsubscribeUrl = config('app.frontend_url') . '/unsubscribe/employer-report/' . $token;

                Mail::to($company->contact_email)->queue(new SourcedJobCandidateReportMail($company, $jobsWithApplicants, $claimUrl, $unsubscribeUrl));

                // Mark jobs as reported
                foreach ($company->jobPostings as $job) {
                    if (is_null($job->last_employer_report_sent_at)) {
                        $job->update(['last_employer_report_sent_at' => now()]);
                    }
                }

                $sentCount++;
                $this->info("Sent report to company {$company->name} at {$company->contact_email}");
                Log::info("Sourced job candidate report sent to {$company->contact_email} for company {$company->name}");
            } catch (\Exception $e) {
                $skippedCount++;
                Log::error("Failed to send sourced job report to {$company->contact_email}: " . $e->getMessage());
                $this->error("Failed to send report to {$company->name}: " . $e->getMessage());
            }
        }

        $this->info("Sourced job reports: {$sentCount} sent, {$skippedCount} skipped.");
    }
}
