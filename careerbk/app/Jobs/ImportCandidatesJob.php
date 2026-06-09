<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use App\Models\Company;
use App\Models\JobPosting;
use App\Models\User;
use App\Models\Candidate;
use App\Models\JobApplication;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use App\Services\SubscriptionService;

class ImportCandidatesJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $candidates;
    protected $companyId;
    protected $jobId;

    /**
     * Create a new job instance.
     */
    public function __construct(array $candidates, int $companyId, int $jobId)
    {
        $this->candidates = $candidates;
        $this->companyId = $companyId;
        $this->jobId = $jobId;
    }

    /**
     * Execute the job.
     */
    public function handle(SubscriptionService $subscriptionService): void
    {
        $company = Company::find($this->companyId);
        $jobPosting = JobPosting::find($this->jobId);

        if (!$company || !$jobPosting) {
            Log::error("ImportCandidatesJob: Company or JobPosting not found.");
            return;
        }

        $employerUser = $company->user;
        $limit = $subscriptionService->getLimit($company, 'max_applicants_per_job');

        // Find the first pipeline stage for the job's pipeline
        $firstStageId = null;
        if ($jobPosting->pipeline_id) {
            $firstStageId = \App\Models\PipelineStage::where('pipeline_id', $jobPosting->pipeline_id)
                ->orderBy('order')
                ->value('id');
        }

        $importedCount = 0;
        $existedCount = 0;

        foreach ($this->candidates as $candidateData) {
            // Check limit row by row
            $currentApplicantsCount = $jobPosting->applications()->count();
            if ($currentApplicantsCount >= $limit) {
                Log::warning("ImportCandidatesJob: Reached max_applicants_per_job limit ({$limit}) for job {$this->jobId}. Stopping import.");
                break;
            }

            $name = $candidateData['name'] ?? null;
            $email = $candidateData['email'] ?? null;
            $phone = $candidateData['phone'] ?? null;
            $password = $candidateData['password'] ?? null;

            if (!$name || !$email || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                continue;
            }

            try {
                DB::beginTransaction();

                // 1. Create or Find User
                $user = User::where('email', $email)->first();
                $isNewUser = false;

                if (!$user) {
                    $user = User::create([
                        'name' => $name,
                        'email' => $email,
                        'password' => Hash::make($password ?: 'Secret123!'),
                        'phone' => $phone,
                        'account' => 1, // Candidate
                    ]);
                    $isNewUser = true;
                    $importedCount++;
                } else if ($phone && !$user->phone) {
                    $existingCandidate = Candidate::where('user_id', $user->id)->first();
                    if ($existingCandidate && $existingCandidate->company_id === $this->companyId) {
                        $user->phone = $phone;
                        $user->save();

                        $existedCount++;
                    }
                }

                // 2. Create Candidate
                $candidate = Candidate::firstOrCreate(
                    ['user_id' => $user->id],
                    [
                        'company_id' => $this->companyId
                    ]
                );

                // 3. Create Job Application
                $application = JobApplication::firstOrCreate(
                    [
                        'user_id' => $user->id,
                        'job_posting_id' => $this->jobId,
                    ],
                    [
                        'pipeline_stage_id' => $firstStageId
                    ]
                );

                DB::commit();

                // 4. Send email if it's a newly created user
                if ($isNewUser && $employerUser) {
                    $htmlContent = view('emails.employer-candidate-created', [
                        'user' => $user,
                        'password' => $password ?: 'Secret123!',
                        'job' => $jobPosting,
                        'company' => $company
                    ])->render();

                    app(\App\Services\BrevoService::class)->sendEmail(
                        $user->email,
                        $user->name,
                        "You've been invited to apply for {$jobPosting->title} at {$company->name}",
                        $htmlContent
                    );
                }

            } catch (\Exception $e) {
                DB::rollBack();
                Log::error("ImportCandidatesJob Error for {$email}: " . $e->getMessage());
            }
        }

        if ($employerUser) {
            $employerUser->notify(new \App\Notifications\CandidatesImportCompleted($jobPosting, $importedCount, $existedCount));
        }
    }
}
