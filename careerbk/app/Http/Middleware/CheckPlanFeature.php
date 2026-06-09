<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckPlanFeature
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, string $feature, string $type = 'boolean'): Response
    {
        $company = null;
        $job = null;
        
        $user = $request->user();
        if ($user && $user->company) {
            $company = $user->company;
        }

        // Resolve JobPosting to accurately check job-specific feature limits (like max_applicants_per_job)
        if ($request->has('job_posting_id')) {
            $job = \App\Models\JobPosting::with('company')->find($request->job_posting_id);
        } elseif ($request->has('job_id')) {
            $job = \App\Models\JobPosting::with('company')->find($request->job_id);
        }

        // If company isn't resolved via auth (i.e. applicant applying organically), get it from the job
        if (!$company && $job) {
            $company = $job->company;
        }

        if (!$company) {
            return response()->json(['error' => 'Company profile required.'], 403);
        }

        $subscriptionService = app(\App\Services\SubscriptionService::class);

        if ($type === 'boolean') {
            if (!$subscriptionService->hasFeature($company, $feature)) {
                return response()->json([
                    'error' => "Your current subscription plan does not support this feature ($feature). Please upgrade."
                ], 403);
            }
        } elseif ($type === 'limit') {
            if ($feature === 'max_applicants_per_job' && $job) {
                $limit = $subscriptionService->getLimit($company, 'max_applicants_per_job');
                $usedCount = $job->applications()->count();

                if ($usedCount >= $limit) {
                    if ($job->status !== 'closed') {
                        $job->update(['status' => 'closed']);
                        // Notify employer that the job was closed due to limit
                        try {
                            $employer = $company->user;
                            if ($employer) {
                                $employer->notify(new \App\Notifications\JobLimitReached($job));
                                
                                $htmlContent = view('emails.job-limit-reached', [
                                    'employer_name' => $employer->name,
                                    'job_title' => $job->title,
                                ])->render();
                                
                                app(\App\Services\BrevoService::class)->sendEmail(
                                    $employer->email,
                                    $employer->name,
                                    "Job Closed: Applicant Limit Reached",
                                    $htmlContent
                                );
                            }
                        } catch (\Exception $e) {
                            \Illuminate\Support\Facades\Log::error("Failed to notify employer of job limit: " . $e->getMessage());
                        }
                    }

                    return response()->json([
                        'error' => "This job application has been closed."
                    ], 422);
                }
            } else {
                $limit = $subscriptionService->getLimit($company, $feature);
                $usedCount = $subscriptionService->getFeatureUsage($company, $feature);
                
                if ($usedCount >= $limit) {
                    return response()->json([
                        'error' => "You have reached your subscription limit for this feature ($feature). Please upgrade."
                    ], 403);
                }
            }
        }

        return $next($request);
    }
}
