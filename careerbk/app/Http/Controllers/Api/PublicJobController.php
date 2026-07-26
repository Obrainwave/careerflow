<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Company;
use App\Models\JobPosting;
use App\Models\User;
use App\Models\Candidate;
use App\Models\JobApplication;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use App\Mail\ApplicationConfirmationMail;

class PublicJobController extends Controller
{
    /**
     * Get the public job posting by company and job slugs.
     */
    public function show($companySlug, $jobSlug)
    {
        $company = Company::where('slug', $companySlug)->first();

        if (!$company) {
            return response()->json(['error' => 'Company not found'], 404);
        }

        $job = JobPosting::where('company_id', $company->id)
            ->where('slug', $jobSlug)
            ->where('is_active', true)
            ->with('company')
            ->first();

        if (!$job) {
            return response()->json(['error' => 'Job posting not found or is no longer active'], 404);
        }

        // Return safe public fields
        return response()->json([
            'id' => $job->id,
            'title' => $job->title,
            'description' => $job->description,
            'location' => $job->location,
            'type' => $job->type,
            'salary_metadata' => $job->salary_metadata,
            'created_at' => $job->created_at,
            'has_admin_contact' => !empty($job->admin_sourced_contact),
            'company' => [
                'name' => $company->name,
                'logo' => $company->logo,
                'website' => $company->website,
                'about' => $company->about ?? null,
            ]
        ]);
    }

    /**
     * Handle public job application/registration.
     */
    public function apply(Request $request, $companySlug, $jobSlug)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'password' => 'required|string|min:8',
            'phone' => 'nullable|string|max:20',
        ]);

        $company = Company::where('slug', $companySlug)->first();

        if (!$company) {
            return response()->json(['error' => 'Company not found'], 404);
        }

        $job = JobPosting::where('company_id', $company->id)
            ->where('slug', $jobSlug)
            ->where('is_active', true)
            ->first();

        if (!$job) {
            return response()->json(['error' => 'Job posting not found or is no longer active'], 404);
        }

        // Check if user with this email already exists
        $existingUser = User::where('email', $request->email)->first();
        if ($existingUser) {
            return response()->json([
                'error' => 'An account with this email already exists. Please log in to apply.'
            ], 409); // Conflict
        }

        DB::beginTransaction();
        try {
            $verificationCode = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
            $expiresAt = now()->addHour();

            // 1. Create the user
            $user = User::create([
                'name' => $request->name,
                'email' => $request->email,
                'password' => Hash::make($request->password),
                'phone' => $request->phone,
                'account' => 1, // Candidate account type
                'verification_code' => $verificationCode,
                'verification_expires_at' => $expiresAt,
            ]);

            // 2. Create the Candidate profile linked to the company
            $candidate = Candidate::firstOrCreate(
                ['user_id' => $user->id],
                ['company_id' => $company->id]
            );

            // 3. Find the first pipeline stage for this job's pipeline
            $firstStageId = null;
            if ($job->pipeline_id) {
                $firstStage = \App\Models\PipelineStage::where('pipeline_id', $job->pipeline_id)
                    ->orderBy('order')
                    ->first();
                $firstStageId = $firstStage->id ?: null;
            }

            // 4. Create the Job Application
            $application = JobApplication::firstOrCreate(
                [
                    'user_id' => $user->id,
                    'job_posting_id' => $job->id,
                ],
                [
                    'pipeline_stage_id' => $firstStageId
                ]
            );

            if ($firstStage) {
                if ($firstStage->progression_mode === 'automatic') {
                    // Trigger auto-progression directly; this will evaluate the stage and notify if it lands somewhere new
                    app(\App\Services\PipelineService::class)->autoProgressApplication($application);
                } else {
                    // It's manual. Just notify them that their application was received for this stage.
                    app(\App\Services\NotificationService::class)->notifyCandidateOfStageUpdate($application);
                }
            }

            DB::commit();
            // --- Send Verification Email Asynchronously ---
            try {
                \App\Jobs\SendVerificationEmailJob::dispatch($user, $verificationCode);
            } catch (\Exception $e) {
                Log::error("Failed to dispatch verification email job to {$user->email}: " . $e->getMessage());
            }

            // --- Send a friendly application confirmation email to the candidate via queued job ---
            try {
                $loginUrl = config('app.frontend_url') . '/login';
                \App\Jobs\SendApplicationConfirmationJob::dispatch($user, $job, $company, $loginUrl);
            } catch (\Exception $e) {
                Log::error("Failed to dispatch application confirmation job to {$user->email}: " . $e->getMessage());
            }
            return response()->json([
                'message' => 'Your application has been submitted successfully! Please check your email for the verification code.',
                'email' => $user->email,
                'requires_verification' => true,
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                ]
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error("Public Job Application Error: " . $e->getMessage());
            return response()->json(['error' => 'An error occurred while processing your application. Please try again.'], 500);
        }
    }
}
