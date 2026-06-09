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
            
            $stats = [
                'total' => JobPosting::whereIn('company_id', $companyIds)->count(),
                'pending' => JobPosting::whereIn('company_id', $companyIds)->where('status', 'pending')->count(),
                'approved' => JobPosting::whereIn('company_id', $companyIds)->where('status', 'approved')->count(),
                'rejected' => JobPosting::whereIn('company_id', $companyIds)->where('status', 'rejected')->count(),
                'closed' => JobPosting::whereIn('company_id', $companyIds)->where('status', 'closed')->count(),
                'total_applicants' => JobApplication::whereIn('job_posting_id', $jobIds)->count(),
                'unread_messages' => Message::where('receiver_id', $request->user()->id)->where('is_read', false)->count(),
                'profile_views' => $profileViews,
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

            // Return both flat layout (backwards compatibility) and nested layout for rich dashboards
            return response()->json(array_merge($stats, [
                'stats' => $stats,
                'recent_applicants' => $recentApplicants,
                'company_slug' => $company ? $company->slug : null,
            ]));
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch stats'], 500);
        }
    }
}
