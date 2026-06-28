<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\JobPosting;
use App\Models\Company;
use App\Models\JobApplication;
use App\Models\Message;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    /**
     * Get dashboard statistics and recent applicants.
     */
    public function stats(Request $request)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            $jobIds = JobPosting::whereIn('company_id', $companyIds)->pluck('id');
            
            $company = Company::where('user_id', $request->user()->id)->first();
            $profileViews = $company ? $company->profile_views : 0;
            $followersCount = $company ? $company->followers()->count() : 0;
            
            $aiCreditsLimit = 0;
            $aiCreditsUsed = 0;
            if ($company) {
                $subscriptionService = app(\App\Services\SubscriptionService::class);
                $aiCreditsLimit = $subscriptionService->getLimit($company, 'monthly_ai_credits', 0);
                $aiCreditsUsed = $subscriptionService->getFeatureUsage($company, 'monthly_ai_credits');
            }
            
            $stats = [
                'total' => JobPosting::whereIn('company_id', $companyIds)->count(),
                'pending' => JobPosting::whereIn('company_id', $companyIds)->where('status', 'pending')->count(),
                'approved' => JobPosting::whereIn('company_id', $companyIds)->where('status', 'approved')->count(),
                'rejected' => JobPosting::whereIn('company_id', $companyIds)->where('status', 'rejected')->count(),
                'closed' => JobPosting::whereIn('company_id', $companyIds)->where('status', 'closed')->count(),
                'total_applicants' => JobApplication::whereIn('job_posting_id', $jobIds)->count(),
                'unread_messages' => Message::where('receiver_id', $request->user()->id)->where('is_read', false)->count(),
                'profile_views' => $profileViews,
                'followers_count' => $followersCount,
                'ai_credits_limit' => $aiCreditsLimit,
                'ai_credits_used' => $aiCreditsUsed,
            ];

            // Get recent applicants (candidates)
            $recentApplicants = JobApplication::whereIn('job_posting_id', $jobIds)
                ->with(['user', 'jobPosting', 'stage'])
                ->latest()
                ->limit(5)
                ->get()
                ->map(function ($app) {
                    return [
                        'id'              => $app->id,
                        'stage'           => $app->stage ? ucfirst($app->stage->name) : 'Pending',
                        'applied_at'      => $app->created_at->diffForHumans(),
                        'candidate_id'    => $app->user->id ?? null,
                        'candidate_name'  => $app->user->name ?? 'Unknown Candidate',
                        'candidate_email' => $app->user->email ?? '',
                        'job_id'          => $app->jobPosting->id ?? null,
                        'job_title'       => $app->jobPosting->title ?? 'Unknown Job',
                    ];
                });

            // Compute last 6 months metrics for dashboard charts
            $monthlyMetrics = [];
            for ($i = 5; $i >= 0; $i--) {
                $date = \Carbon\Carbon::now()->subMonths($i);
                $year = $date->year;
                $month = $date->month;
                $monthName = $date->format('M');

                $jobsCount = JobPosting::whereIn('company_id', $companyIds)
                    ->whereYear('created_at', $year)
                    ->whereMonth('created_at', $month)
                    ->count();

                $appsCount = JobApplication::whereIn('job_posting_id', $jobIds)
                    ->whereYear('created_at', $year)
                    ->whereMonth('created_at', $month)
                    ->count();

                $hiredCount = JobApplication::whereIn('job_posting_id', $jobIds)
                    ->whereYear('created_at', $year)
                    ->whereMonth('created_at', $month)
                    ->whereHas('stage', function ($q) {
                        $q->whereRaw('LOWER(name) LIKE ? OR LOWER(name) LIKE ?', ['%offer%', '%hire%']);
                    })
                    ->count();

                $monthlyMetrics[] = [
                    'month' => $monthName,
                    'jobs' => $jobsCount,
                    'applications' => $appsCount,
                    'hired' => $hiredCount,
                ];
            }

            // Return both flat layout (backwards compatibility) and nested layout for rich dashboards
            return response()->json(array_merge($stats, [
                'stats' => $stats,
                'recent_applicants' => $recentApplicants,
                'monthly_metrics' => $monthlyMetrics,
                'company_slug' => $company ? $company->slug : null,
            ]));
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch stats'], 500);
        }
    }
}
