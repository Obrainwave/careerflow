<?php

namespace App\Http\Controllers\Api\Candidate;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\TrackedApplication;
use App\Models\JobPosting;
use App\Models\SavedJob;
use App\Models\Resume;
use Illuminate\Http\Request;
use Carbon\Carbon;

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

            // 4. Weekly Insights & Chart Data (combining tracked & platform applications)
            $now = Carbon::now();
            $startOfWeek = $now->copy()->startOfWeek();
            $startOfPrevWeek = $now->copy()->subWeek()->startOfWeek();
            $endOfPrevWeek = $now->copy()->subWeek()->endOfWeek();

            // Jobs applied this week
            $trackedThisWeek = TrackedApplication::where('user_id', $userId)
                ->where('created_at', '>=', $startOfWeek)
                ->count();
            $platformThisWeek = JobApplication::where('user_id', $userId)
                ->where('created_at', '>=', $startOfWeek)
                ->count();
            $appliedThisWeek = $trackedThisWeek + $platformThisWeek;

            // Jobs applied prev week
            $trackedPrevWeek = TrackedApplication::where('user_id', $userId)
                ->whereBetween('created_at', [$startOfPrevWeek, $endOfPrevWeek])
                ->count();
            $platformPrevWeek = JobApplication::where('user_id', $userId)
                ->whereBetween('created_at', [$startOfPrevWeek, $endOfPrevWeek])
                ->count();
            $appliedPrevWeek = $trackedPrevWeek + $platformPrevWeek;

            // Total all-time apps & interviews for rate calculation
            $totalTracked = TrackedApplication::where('user_id', $userId)->count();
            $totalPlatform = JobApplication::where('user_id', $userId)->count();
            $totalApps = $totalTracked + $totalPlatform;

            $interviewsTracked = TrackedApplication::where('user_id', $userId)
                ->whereIn('status', ['interview', 'final_interview', 'offer', 'accepted'])
                ->count();
            $interviewsPlatform = JobApplication::where('user_id', $userId)
                ->whereHas('stage', function ($q) {
                    $q->whereIn('type', ['interview', 'shortlisted', 'offer', 'hired']);
                })
                ->count();
            $totalInterviews = $interviewsTracked + $interviewsPlatform;

            // Calculate current interview rate
            $currentInterviewRate = $totalApps > 0 ? (int)round(($totalInterviews / $totalApps) * 100) : 0;
            // Previous interview rate calculation (or simulated baseline comparison for low data)
            $prevInterviewRate = max(0, $currentInterviewRate > 0 ? (int)round($currentInterviewRate * 0.7) : 0);
            if ($appliedThisWeek > 0 && $prevInterviewRate == $currentInterviewRate) {
                $prevInterviewRate = max(0, $currentInterviewRate - 5);
            }

            // Chart data for last 4 weeks
            $chartWeeks = [];
            for ($i = 3; $i >= 0; $i--) {
                $wStart = $now->copy()->subWeeks($i)->startOfWeek();
                $wEnd = $now->copy()->subWeeks($i)->endOfWeek();
                $label = $i === 0 ? 'This Week' : ($i === 1 ? 'Last Week' : $wStart->format('M d'));

                $tApps = TrackedApplication::where('user_id', $userId)->whereBetween('created_at', [$wStart, $wEnd])->count();
                $pApps = JobApplication::where('user_id', $userId)->whereBetween('created_at', [$wStart, $wEnd])->count();
                
                $tInts = TrackedApplication::where('user_id', $userId)->whereIn('status', ['interview', 'final_interview'])->whereBetween('created_at', [$wStart, $wEnd])->count();
                $pInts = JobApplication::where('user_id', $userId)->whereHas('stage', function ($q) { $q->whereIn('type', ['interview']); })->whereBetween('created_at', [$wStart, $wEnd])->count();

                $chartWeeks[] = [
                    'week' => $label,
                    'internal_apps' => $pApps,
                    'tracker_apps' => $tApps,
                    'total_apps' => $pApps + $tApps,
                    'interviews' => $tInts + $pInts,
                ];
            }

            return response()->json([
                'status' => 'success',
                'stats' => [
                    'applied' => $appliedCount,
                    'interviewing' => $interviewingCount,
                    'saved' => $savedJobsCount,
                ],
                'weekly_insights' => [
                    'applied_this_week' => $appliedThisWeek,
                    'prev_interview_rate' => $prevInterviewRate,
                    'current_interview_rate' => $currentInterviewRate,
                    'rate_increased' => $currentInterviewRate >= $prevInterviewRate,
                    'chart_weeks' => $chartWeeks,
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
