<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\JobPosting;
use App\Models\Company;
use App\Notifications\ApplicationStageUpdated;
use App\Services\BrevoService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class ApplicationController extends Controller
{
    /**
     * List applications for a specific job.
     */
    public function index(Request $request, $jobId)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            $job = JobPosting::whereIn('company_id', $companyIds)->findOrFail($jobId);

            $applications = JobApplication::where('job_posting_id', $job->id)
                ->with(['user', 'resume'])
                ->latest()
                ->get();

            return response()->json($applications);
        } catch (\Exception $e) {
            Log::error($e->getMessage());
            return response()->json(['error' => $e->getMessage() ?? 'Failed to fetch applications'], 500);
        }
    }

    /**
     * Show application details for employer.
     */
    public function show(Request $request, $id)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            
            $application = JobApplication::with(['user', 'resume', 'jobPosting'])
                ->whereHas('jobPosting', function($query) use ($companyIds) {
                    $query->whereIn('company_id', $companyIds);
                })
                ->findOrFail($id);

            return response()->json($application);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Application not found'], 404);
        }
    }

    /**
     * Update application stage (Kanban move) and notes.
     */
    public function update(Request $request, $id)
    {
        try {
            $request->validate([
                'stage' => 'sometimes|string|in:' . implode(',', JobApplication::getStages()),
                'employer_notes' => 'sometimes|nullable|string',
            ]);

            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            
            $application = JobApplication::whereHas('jobPosting', function($query) use ($companyIds) {
                    $query->whereIn('company_id', $companyIds);
                })
                ->findOrFail($id);

            $oldStage = $application->stage;
            
            $application->update($request->only(['stage', 'employer_notes']));

            if ($request->has('stage') && $request->stage !== $oldStage) {
                $application->update(['stage_changed_at' => now()]);
                
                // Anti-spam & Brevo Email logic
                $this->notifyCandidateOfStageUpdate($application);
            }

            return response()->json($application);
        } catch (\Exception $e) {
            Log::error("Failed to update application #{$id}: " . $e->getMessage());
            return response()->json(['error' => 'Failed to update application'], 500);
        }
    }

    /**
     * Handle Brevo Email notification with spam protection.
     */
    protected function notifyCandidateOfStageUpdate(JobApplication $application)
    {
        // 1. Abuse Control: Don't notify if the stage is the same as the last notified one
        if ($application->last_notified_stage === $application->stage) {
            return;
        }

        // 2. Cooldown Control: Don't notify if we notified within the last 5 minutes 
        // (prevents flip-flopping spam while employer is deciding)
        if ($application->last_notified_at && $application->last_notified_at->diffInMinutes(now()) < 5) {
            return;
        }

        try {
            $user = $application->user;
            $job = $application->jobPosting;
            $company = $job->company;
            $brevo = app(BrevoService::class);

            $htmlContent = view('emails.application-status', [
                'user_name' => $user->name,
                'job_title' => $job->title,
                'company_name' => $company->name,
                'stage' => $application->stage,
                'login_url' => config('app.frontend_url') . '/candidate/applications'
            ])->render();

            $settings = $user->settings;
            $prefs = $settings->preferences ?? [];
            $receiveEmployerEmails = (bool) ($prefs['receive_employer_emails'] ?? true);

            if ($receiveEmployerEmails) {
                $brevo->sendEmail(
                    $user->email, 
                    $user->name, 
                    "Update on your application for {$job->title}", 
                    $htmlContent
                );
            }

            // Update tracking info
            $application->update([
                'last_notified_stage' => $application->stage,
                'last_notified_at' => now()
            ]);

            // Database notification (for in-app alerts)
            $user->notify(new ApplicationStageUpdated($application));
        } catch (\Exception $e) {
            Log::error("Failed to send stage update email to {$application->user->email}: " . $e->getMessage());
        }
    }

    /**
     * Delete/Reject application permanently.
     */
    public function destroy(Request $request, $id)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            
            $application = JobApplication::whereHas('jobPosting', function($query) use ($companyIds) {
                $query->whereIn('company_id', $companyIds);
            })->findOrFail($id);

            $application->delete();

            return response()->json(['message' => 'Application deleted successfully']);
        } catch (\Exception $e) {
            Log::error("Failed to delete application #{$id}: " . $e->getMessage());
            return response()->json(['error' => 'Failed to delete application'], 500);
        }
    }
}
