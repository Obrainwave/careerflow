<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\JobApplication;
use App\Models\JobPosting;
use App\Models\CandidateAttempt;
use App\Models\Assessment;
use App\Models\Interview;
use App\Models\OfferLetter;
use App\Models\CandidateTimelineEvent;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class AnalyticsController extends Controller
{
    /**
     * Return all ATS analytics metrics for the authenticated employer (PRD §15).
     */
    public function index(Request $request)
    {
        try {
            $company = Company::where('user_id', $request->user()->id)->first();

            if (!$company) {
                return response()->json(['error' => 'Company profile required to view analytics.'], 403);
            }

            $companyId = $company->id;

            // ── 1. Applications per job (top 10 by volume) ──────────────────────────
            $applicationsPerJob = JobPosting::where('company_id', $companyId)
                ->withCount('applications')
                ->orderByDesc('applications_count')
                ->limit(10)
                ->get(['id', 'title'])
                ->map(fn($j) => ['job' => $j->title, 'count' => $j->applications_count]);

            // All application IDs belonging to this company (used across multiple metrics)
            $companyAppIds = JobApplication::whereHas(
                'jobPosting', fn($q) => $q->where('company_id', $companyId)
            )->pluck('id');

            $totalApps = $companyAppIds->count();

            // ── 2. Assessment completion rate + average score ────────────────────────
            $assessmentIds = Assessment::where('company_id', $companyId)->pluck('id');
            $totalAttempts     = CandidateAttempt::whereIn('assessment_id', $assessmentIds)->count();
            $completedAttempts = CandidateAttempt::whereIn('assessment_id', $assessmentIds)
                ->whereIn('status', ['submitted', 'graded'])->count();
            $avgScore = CandidateAttempt::whereIn('assessment_id', $assessmentIds)
                ->whereIn('status', ['submitted', 'graded'])
                ->whereNotNull('score')
                ->avg('score');

            $assessmentCompletionRate = $totalAttempts > 0
                ? round(($completedAttempts / $totalAttempts) * 100, 1)
                : 0;

            // ── 3. Interview conversion rate ─────────────────────────────────────────
            $appsWithInterview = Interview::whereIn('application_id', $companyAppIds)
                ->distinct('application_id')
                ->count('application_id');

            $interviewConversionRate = $totalApps > 0
                ? round(($appsWithInterview / $totalApps) * 100, 1)
                : 0;

            // ── 4. Time-to-hire (applied → offer_accepted via timeline events) ───────
            $appliedEvents = CandidateTimelineEvent::whereIn('application_id', $companyAppIds)
                ->where('event_type', 'applied')
                ->get(['application_id', 'created_at'])
                ->keyBy('application_id');

            $acceptedEvents = CandidateTimelineEvent::whereIn('application_id', $companyAppIds)
                ->where('event_type', 'offer_accepted')
                ->get(['application_id', 'created_at'])
                ->keyBy('application_id');

            $hireDays = [];
            foreach ($acceptedEvents as $appId => $accepted) {
                if (isset($appliedEvents[$appId])) {
                    $days = $appliedEvents[$appId]->created_at->diffInDays($accepted->created_at);
                    $hireDays[] = $days;
                }
            }
            $avgTimeToHireDays = count($hireDays) > 0
                ? round(array_sum($hireDays) / count($hireDays), 1)
                : null;

            // ── 5. Offer acceptance rate ─────────────────────────────────────────────
            $totalOffers    = OfferLetter::whereIn('application_id', $companyAppIds)->count();
            $acceptedOffers = OfferLetter::whereIn('application_id', $companyAppIds)
                ->where('status', 'accepted')->count();

            $offerAcceptanceRate = $totalOffers > 0
                ? round(($acceptedOffers / $totalOffers) * 100, 1)
                : 0;

            // ── Monthly application trend (last 6 months) ────────────────────────────
            $monthlyTrend = [];
            for ($i = 5; $i >= 0; $i--) {
                $date  = Carbon::now()->subMonths($i);
                $start = $date->copy()->startOfMonth();
                $end   = $date->copy()->endOfMonth();

                $monthlyTrend[] = [
                    'month'        => $date->format('M Y'),
                    'applications' => JobApplication::whereIn('id', $companyAppIds)
                        ->whereBetween('created_at', [$start, $end])
                        ->count(),
                ];
            }

            return response()->json([
                'summary' => [
                    'total_applications'   => $totalApps,
                    'total_offers'         => $totalOffers,
                    'accepted_offers'      => $acceptedOffers,
                    'apps_with_interview'  => $appsWithInterview,
                    'total_attempts'       => $totalAttempts,
                    'completed_attempts'   => $completedAttempts,
                ],
                'applications_per_job'      => $applicationsPerJob,
                'assessment_completion_rate' => $assessmentCompletionRate,
                'assessment_avg_score'       => $avgScore ? round($avgScore, 1) : null,
                'interview_conversion_rate'  => $interviewConversionRate,
                'avg_time_to_hire_days'      => $avgTimeToHireDays,
                'offer_acceptance_rate'      => $offerAcceptanceRate,
                'monthly_application_trend'  => $monthlyTrend,
            ]);
        } catch (\Exception $e) {
            Log::error('Employer analytics failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch analytics'], 500);
        }
    }
}
