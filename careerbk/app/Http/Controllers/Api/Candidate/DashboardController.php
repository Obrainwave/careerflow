<?php

namespace App\Http\Controllers\Api\Candidate;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\JobPosting;
use App\Models\SavedJob;
use App\Models\Resume;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    /**
     * GET /api/candidate/dashboard
     * Returns dynamic metrics, recent activities, and recommended jobs for the candidate.
     */
    public function __invoke(Request $request)
    {
        try {
            $user = $request->user();
            $userId = $user->id;

            // 1. Metric Counts
            $appliedCount = JobApplication::where('user_id', $userId)->count();
            $interviewingCount = JobApplication::where('user_id', $userId)
                ->whereHas('stage', function ($q) {
                    $q->whereIn('type', ['interview', 'shortlisted', 'assessment', 'coding', 'review']);
                })
                ->count();
            $savedJobsCount = SavedJob::where('user_id', $userId)->count();

            // 2. Recent Applications / Activity
            $recentApplications = JobApplication::where('user_id', $userId)
                ->with(['jobPosting.company', 'stage'])
                ->latest()
                ->limit(3)
                ->get()
                ->map(function ($app) {
                    return [
                        'id' => $app->id,
                        'title' => $app->jobPosting->title ?? 'Untitled Job',
                        'company' => $app->jobPosting->company->name ?? 'Unknown Company',
                        'status' => $app->stage ? ucfirst($app->stage->name) : 'Pending',
                        'time' => $app->created_at->diffForHumans(),
                        'logo' => $app->jobPosting->company->logo ?? null,
                    ];
                });

            // $resume = Resume::where('user_id', $userId)->select('id', 'user_id', 'job_title', 'skills', 'summary', 'experience')->latest()->first();
            // $searchText = implode(' ', [
            //     $resume->job_title,
            //     $resume->summary,
            //     implode(' ', $resume->skills ?? []),
            //     collect($resume->experience ?? [])
            //         ->pluck('role')
            //         ->implode(' ')
            // ]);


            // 3. Recommended Jobs (fetch active & approved job postings)
            $recommendedJobs = JobPosting::where('is_active', true)
                ->where('status', 'approved')
                ->with(['company', 'category'])
                // ->where(function($q) use($skills) {
                //     $q->where('des')
                // })
                ->latest()
                ->limit(10)
                ->get()
                ->map(function ($job) {
                    $salary = 'Salary Negotiable';
                    $meta = $job->salary_metadata;
                    if ($meta && is_array($meta)) {
                        $min = isset($meta['min']) && $meta['min'] ? '$' . number_format($meta['min'] / 1000, 0) . 'k' : null;
                        $max = isset($meta['max']) && $meta['max'] ? '$' . number_format($meta['max'] / 1000, 0) . 'k' : null;
                        if ($min && $max) {
                            $salary = "{$min} - {$max}";
                        } elseif ($min) {
                            $salary = "{$min}+";
                        }
                    }

                    return [
                        'id' => $job->id,
                        'slug' => $job->slug,
                        'title' => $job->title,
                        'company' => $job->company->name ?? 'Unknown Company',
                        'location' => $job->location,
                        'salary' => $salary,
                        'logo' => $job->company->logo ?? null,
                    ];
                });

            return response()->json([
                'status' => 'success',
                'stats' => [
                    'applied' => $appliedCount,
                    'interviewing' => $interviewingCount,
                    'saved' => $savedJobsCount,
                ],
                'activities' => $recentApplications,
                'recommendations' => $recommendedJobs,
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to load dashboard metrics',
                'details' => $e->getMessage()
            ], 500);
        }
    }
}
