<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\Resume;
use App\Models\User;
use App\Models\JobPosting;
use App\Models\CompanyCreditHistory;
use App\Services\SubscriptionService;
use App\Services\AiService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class FollowersController extends Controller
{
    /**
     * Get candidates following the employer's company with rich profile details.
     */
    public function index(Request $request)
    {
        try {
            $user = $request->user();
            $company = Company::where('user_id', $user->id)->first();

            if (!$company) {
                return response()->json(['error' => 'Company profile not found'], 404);
            }

            $search = $request->query('search');
            $perPage = $request->query('per_page', 12);

            $query = $company->followers();

            if ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'ilike', "%{$search}%")
                        ->orWhere('email', 'ilike', "%{$search}%")
                        ->orWhere('about', 'ilike', "%{$search}%");
                });
            }

            $followers = $query->paginate($perPage);

            $latestJob = $company->jobPostings()->latest()->first();

            $formattedFollowers = collect($followers->items())->map(function ($follower) use ($latestJob) {
                // Get latest resume for candidate
                $resume = Resume::where('user_id', $follower->id)->latest()->first();

                $completenessScore = $this->calculateProfileCompleteness($follower, $resume);

                $skills = [];
                if ($resume && is_array($resume->skills)) {
                    $skills = $resume->skills;
                }

                $education = [];
                if ($resume && is_array($resume->education)) {
                    $education = $resume->education;
                }

                return [
                    'id' => $follower->id,
                    'name' => $follower->name,
                    'email' => $follower->email,
                    'phone' => $follower->phone,
                    'location' => $follower->location,
                    'avatar' => $follower->avatar,
                    'about' => $follower->about,
                    'website' => $follower->website,
                    'followed_at' => $follower->pivot->created_at ? $follower->pivot->created_at->diffForHumans() : null,
                    'profile_completion_score' => $completenessScore,
                    'job_title' => $resume->job_title ?? null,
                    'summary' => $resume->summary ?? $follower->about ?? null,
                    'skills' => $skills,
                    'education' => $education,
                    'has_resume' => !is_null($resume),
                    'resume_id' => $resume->id ?? null,
                    'company_job_id' => $latestJob->id ?? null,
                    'company_job_title' => $latestJob->title ?? 'General Inquiry',
                ];
            });

            return response()->json([
                'data' => $formattedFollowers,
                'current_page' => $followers->currentPage(),
                'last_page' => $followers->lastPage(),
                'total' => $followers->total(),
                'per_page' => $followers->perPage(),
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch followers: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Calculate candidate profile completeness score (0 - 100%)
     * Mirrors frontend calculateProfileCompleteness logic exactly.
     */
    private function calculateProfileCompleteness($user, $resume): int
    {
        $pct = 0;

        // Profile Data (25%)
        if ($user && !empty(trim($user->name ?? '')))
            $pct += 5;
        if ($user && !empty(trim($user->phone ?? '')))
            $pct += 5;
        if ($user && !empty(trim($user->location ?? '')))
            $pct += 5;
        if ($user && !empty(trim($user->avatar ?? '')))
            $pct += 5;
        if ($user && !empty(trim($user->website ?? '')))
            $pct += 5;

        // Resume Data (75%)
        if ($resume) {
            if (!empty(trim($resume->job_title ?? '')))
                $pct += 7;
            if (!empty(trim($resume->summary ?? '')))
                $pct += 8;
            if (is_array($resume->experience) && count($resume->experience) > 0)
                $pct += 15;
            if (is_array($resume->education) && count($resume->education) > 0)
                $pct += 10;
            if (is_array($resume->skills) && count($resume->skills) > 0)
                $pct += 15;
            if (is_array($resume->references) && count($resume->references) > 0)
                $pct += 5;
            if (is_array($resume->projects) && count($resume->projects) > 0)
                $pct += 10;
            if (is_array($resume->certifications) && count($resume->certifications) > 0)
                $pct += 3;
            if (is_array($resume->social_links) && count($resume->social_links) > 0)
                $pct += 2;
        }

        return min(100, $pct);
    }

    /**
     * Evaluate & score a candidate follower with AI dynamically.
     */
    public function scoreCandidate(Request $request, $id)
    {
        try {
            $user = $request->user();
            $company = Company::where('user_id', $user->id)->first();

            if (!$company) {
                return response()->json(['error' => 'Company profile not found'], 404);
            }

            $subscriptionService = app(SubscriptionService::class);
            $activeSub = $subscriptionService->getActiveSubscription($company);
            if ($activeSub) {
                $activeSub->load('pricingPlan');
            }

            // 1. Check if AI scoring feature is enabled on subscription plan
            $hasAiScoring = $subscriptionService->hasFeature($company, 'ai_scoring');
            if (!$hasAiScoring) {
                return response()->json([
                    'error' => 'AI_SCORING_NOT_INCLUDED',
                    'message' => 'AI Candidate Scoring is not included in your current subscription plan. Please upgrade to unlock full AI candidate evaluation.'
                ], 403);
            }

            // 2. Check monthly AI credits quota
            $limit = $subscriptionService->getLimit($company, 'monthly_ai_credits', 0);
            $used = $subscriptionService->getFeatureUsage($company, 'monthly_ai_credits');

            if ($limit !== -1 && $limit !== 0 && $used >= $limit) {
                return response()->json([
                    'error' => 'AI_CREDITS_EXHAUSTED',
                    'message' => 'Your monthly AI credits have been exhausted. Please upgrade your subscription plan.'
                ], 403);
            }

            // 3. Find candidate user and resume
            $candidateUser = User::find($id);
            if (!$candidateUser) {
                return response()->json(['error' => 'Candidate user profile not found'], 404);
            }

            $resume = Resume::where('user_id', $candidateUser->id)->latest()->first();

            // 4. Resolve Job Posting Context
            $jobDescription = "General candidate evaluation for {$company->name}";
            if ($request->filled('job_posting_id')) {
                $job = JobPosting::where('company_id', $company->id)->find($request->job_posting_id);
                if ($job) {
                    $jobDescription = "Job Title: {$job->title}\nLocation: {$job->location}\nDescription:\n{$job->description}";
                }
            } else {
                $latestJob = $company->jobPostings()->latest()->first();
                if ($latestJob) {
                    $jobDescription = "Job Title: {$latestJob->title}\nLocation: {$latestJob->location}\nDescription:\n{$latestJob->description}";
                }
            }

            // Assemble Resume text
            $resumeTextParts = [
                "Name: {$candidateUser->name}",
                "Email: {$candidateUser->email}",
                "Phone: " . ($candidateUser->phone ?? 'N/A'),
                "Location: " . ($candidateUser->location ?? 'N/A'),
                "About: " . ($candidateUser->about ?? 'N/A'),
            ];

            if ($resume) {
                if ($resume->job_title)
                    $resumeTextParts[] = "Job Title: {$resume->job_title}";
                if ($resume->summary)
                    $resumeTextParts[] = "Summary: {$resume->summary}";
                if ($resume->experience)
                    $resumeTextParts[] = "Experience:\n" . (is_array($resume->experience) ? json_encode($resume->experience) : $resume->experience);
                if ($resume->education)
                    $resumeTextParts[] = "Education:\n" . (is_array($resume->education) ? json_encode($resume->education) : $resume->education);
                if ($resume->skills)
                    $resumeTextParts[] = "Skills:\n" . (is_array($resume->skills) ? implode(', ', $resume->skills) : $resume->skills);
            }

            $resumeText = implode("\n\n", $resumeTextParts);

            // 5. Invoke AiService
            $aiService = app(AiService::class);
            $supplementaryPrompt = $request->input('prompt', '');

            $result = $aiService->scoreCandidate($jobDescription, $resumeText, '', $supplementaryPrompt);

            if (!$result) {
                return response()->json(['error' => 'AI evaluation service encountered a temporary failure.'], 500);
            }

            // 6. Deduct Credits & Log Audit Trail atomically
            $creditsDeducted = $result['credits_deducted'] ?? 1;

            DB::transaction(function () use ($subscriptionService, $company, $activeSub, $creditsDeducted, $candidateUser) {
                $subscriptionService->incrementFeatureUsage($company, 'monthly_ai_credits', $creditsDeducted);

                CompanyCreditHistory::create([
                    'company_id' => $company->id,
                    'company_subscription_id' => $activeSub->id,
                    'ai_credits_used' => $creditsDeducted,
                ]);
            });

            return response()->json([
                'score' => $result['score'] ?? 75,
                'recommendation' => $result['recommendation'] ?? 'Match',
                'summary' => $result['summary'] ?? 'Candidate profile evaluation completed.',
                'strengths' => $result['strengths'] ?? [],
                'concerns' => $result['concerns'] ?? [],
                'prompt_tokens' => $result['prompt_tokens'] ?? 0,
                'completion_tokens' => $result['completion_tokens'] ?? 0,
                'total_tokens' => $result['total_tokens'] ?? 0,
                'credits_deducted' => $creditsDeducted,
            ]);

        } catch (\Exception $e) {
            Log::error("FollowersController@scoreCandidate error: " . $e->getMessage());
            return response()->json(['error' => 'Failed to score candidate: ' . $e->getMessage()], 500);
        }
    }
}
