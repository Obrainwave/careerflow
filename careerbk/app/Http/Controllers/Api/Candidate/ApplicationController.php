<?php

namespace App\Http\Controllers\Api\Candidate;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\JobPosting;
use App\Models\CandidateTimelineEvent;
use App\Notifications\NewApplicationReceived;
use App\Services\SubscriptionService;
use App\Services\GeoLocationService;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use App\Mail\NewApplicationMail;

class ApplicationController extends Controller
{
    /**
     * List candidate's applications.
     */
    public function index(Request $request)
    {
        try {
            $query = JobApplication::where('user_id', $request->user()->id)
                ->with(['jobPosting.company', 'jobPosting.category', 'stage.assessment']);

            if ($request->has('stage') && $request->stage !== '') {
                $query->whereHas('stage', function ($q) use ($request) {
                    $q->where('type', $request->stage);
                });
            }

            $applications = $query->latest()->paginate(15);

            return response()->json($applications);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch applications'], 500);
        }
    }

    /**
     * Submit a new application.
     */
    public function store(Request $request)
    {
        try {
            $request->validate([
                'job_posting_id' => 'required|exists:job_postings,id',
                'resume_id'      => 'nullable|exists:resumes,id',
                'cover_letter'   => 'nullable|string|max:5000',
            ]);

            $job = JobPosting::findOrFail($request->job_posting_id);

            // 1. Verify job is active and accepts internal applications
            if (!$job->is_active || $job->status !== 'approved' || $job->application_type !== 'internal') {
                return response()->json(['error' => 'This job is not accepting applications through the platform.'], 422);
            }

            // 2. Verify resume requirement
            if ($job->resume_required && !$request->resume_id) {
                return response()->json(['error' => 'A resume is required for this application.'], 422);
            }

            // 3. Prevent duplicate applications
            $exists = JobApplication::where('job_posting_id', $job->id)
                ->where('user_id', $request->user()->id)
                ->exists();

            if ($exists) {
                return response()->json(['error' => 'You have already applied for this position.'], 422);
            }

            // The limit logic is now handled by the `CheckPlanFeature` middleware on the route.

            $geoService = app(GeoLocationService::class);
            $ip = $geoService->getClientIp($request);
            $country = null;
            $state = null;

            if ($ip) {
                try {
                    $details = $geoService->resolveIpDetails($ip);
                    if ($details) {
                        $country = $details['country'] ?? null;
                        $state = $details['state'] ?? null;
                        
                        // Synchronize candidate user profile location as well
                        if (!empty($details['city']) && !empty($details['country'])) {
                            $location = "{$details['city']}, {$details['country']}";
                            $request->user()->update(['location' => $location]);
                        }
                    }
                } catch (\Exception $e) {
                    Log::warning("Failed to resolve candidate location from request: " . $e->getMessage());
                }
            }

            $firstStage = \App\Models\PipelineStage::where('pipeline_id', $job->pipeline_id)->orderBy('order')->first();
          
            $application = JobApplication::create([
                'job_posting_id' => $job->id,
                'user_id'        => $request->user()->id,
                'resume_id'      => $request->resume_id,
                'cover_letter'   => $request->cover_letter,
                'pipeline_stage_id' => $firstStage ? $firstStage->id : null,
                'ip_address'     => $ip,
                'country'        => $country,
                'state'          => $state,
                'ai_status'      => $job->ai_scoring_enabled ? 'pending' : null,
            ]);

            // Dispatch Keyword Scoring Job if enabled
            if ($job->keyword_scoring_enabled && $application->resume) {
                \App\Jobs\ProcessApplicationKeywordScore::dispatch($application->id);
            }

            // Dispatch AI Scoring Job if enabled
            if ($job->ai_scoring_enabled) {
                \App\Jobs\ProcessApplicationAiScore::dispatch($application->id);
            }
           
            // Handle candidate progression and notification properly
            if ($firstStage) {
                if ($firstStage->progression_mode === 'automatic') {
                    // Trigger auto-progression directly; this will evaluate the stage and notify if it lands somewhere new
                    app(\App\Services\PipelineService::class)->autoProgressApplication($application);
                } else {
                    // It's manual. Just notify them that their application was received for this stage.
                    app(\App\Services\NotificationService::class)->notifyCandidateOfStageUpdate($application);
                }
            }

            // Notify Employer
            $employer = $job->company->user;
            if ($employer) {
                // In-App Database Notification
                $employer->notify(new NewApplicationReceived($application));

                // Explicit Brevo Email
                try {
                    $jobTitle = $job->title;
                    $candidateName = $request->user()->name;
                    $url = config('app.frontend_url') . "/company/jobs/{$job->id}/applications";
                    
                    Mail::to($employer->email)->queue(new NewApplicationMail(
                        $employer->name,
                        $jobTitle,
                        $candidateName,
                        $url
                    ));
                } catch (\Exception $e) {
                    Log::error("Failed to send Brevo email to employer for new application: " . $e->getMessage());
                }
            }

            return response()->json($application, 201);
        } catch (ValidationException $e) {
            return response()->json(['errors' => $e->errors()], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to submit application'], 500);
        }
    }

    /**
     * Show application details.
     */
    public function show(Request $request, $id)
    {
        try {
            $application = JobApplication::where('user_id', $request->user()->id)
                ->with(['jobPosting.company', 'jobPosting.category', 'resume', 'stage.assessment', 'attempts'])
                ->findOrFail($id);
            return response()->json($application);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Application not found'], 404);
        }
    }

    /**
     * Withdraw application.
     */
    public function destroy(Request $request, $id)
    {
        try {
            $application = JobApplication::where('user_id', $request->user()->id)->findOrFail($id);
            
            // Only allow withdrawal if not already in final stages? 
            // For now, allow any withdrawal.
            $application->delete();

            return response()->json(['message' => 'Application withdrawn successfully']);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to withdraw application'], 500);
        }
    }

    /**
     * Return the timeline events for a specific application (candidate-scoped).
     */
    public function timeline(Request $request, $id)
    {
        try {
            $application = JobApplication::where('user_id', $request->user()->id)->findOrFail($id);

            $events = CandidateTimelineEvent::with('user:id,name')
                ->where('application_id', $application->id)
                ->orderBy('created_at', 'desc')
                ->get();

            return response()->json($events);
        } catch (\Exception $e) {
            Log::error("Failed to fetch candidate timeline for application #{$id}: " . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch timeline'], 500);
        }
    }
}
