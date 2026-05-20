<?php

namespace App\Http\Controllers\Api\Candidate;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\JobPosting;
use App\Notifications\NewApplicationReceived;
use App\Services\SubscriptionService;
use App\Services\GeoLocationService;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Log;

class ApplicationController extends Controller
{
    /**
     * List candidate's applications.
     */
    public function index(Request $request)
    {
        try {
            $applications = JobApplication::where('user_id', $request->user()->id)
                ->with(['jobPosting.company', 'jobPosting.category'])
                ->latest()
                ->paginate(15);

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

            // 4. Enforce Employer Subscription Applicant Limit
            $company = $job->company;
            if ($company) {
                $subscriptionService = app(SubscriptionService::class);
                if (!$subscriptionService->checkApplicantLimit($company, $job)) {
                    return response()->json([
                        'error' => 'This job listing is no longer accepting new applicants due to subscription limits.'
                    ], 422);
                }
            }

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

            $application = JobApplication::create([
                'job_posting_id' => $job->id,
                'user_id'        => $request->user()->id,
                'resume_id'      => $request->resume_id,
                'cover_letter'   => $request->cover_letter,
                'stage'          => JobApplication::STAGE_APPLIED,
                'ip_address'     => $ip,
                'country'        => $country,
                'state'          => $state,
            ]);

            // Notify Employer
            $employer = $job->company->user;
            if ($employer) {
                $employer->notify(new NewApplicationReceived($application));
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
                ->with(['jobPosting.company', 'jobPosting.category', 'resume'])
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
}
