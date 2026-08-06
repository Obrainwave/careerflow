<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobPosting;
use App\Models\Category;
use App\Models\Setting;
use App\Models\JobApplication;
use App\Models\SearchQueryLog;
use App\Services\AiService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class JobController extends Controller
{
    /**
     * GET /api/jobs
     *
     * Hybrid search: semantic vector search (pgvector cosine) + PostgreSQL full-text (GIN).
     * Falls back to full-text only when no embedding provider is active.
     *
     * Query params:
     *   q           – search query (triggers hybrid search)
     *   category_id – exact category filter
     *   location    – string match inside salary_metadata->location
     *   type        – string match inside salary_metadata->type (full-time|contract|freelance)
     *   salary_min  – integer, salary_metadata->min >= value
     *   salary_max  – integer, salary_metadata->max <= value
     *   page        – pagination (default 15 per page)
     */
    public function index(Request $request)
    {
        try {
            // Optionally resolve authenticated user (public route — no 401 thrown if not auth'd)
            $user = auth('sanctum')->setRequest($request)->user();

            $query = JobPosting::with(['category', 'company', 'activePromotions.promotionPackage'])
                ->where('status', 'approved')
                ->where('is_active', true)
                ->where(function ($q) {
                    $q->where('is_homepage_featured', false)
                        ->orWhereNull('is_homepage_featured');
                })
                ->where(function ($q) {
                    $q->where('is_pinned', false)
                        ->orWhereNull('is_pinned');
                });

            $isPersonalized = false;
            $hasExplicitFilters = $request->query('q')
                || $request->query('category_id')
                || $request->query('location')
                || $request->query('type')
                || $request->query('salary_min')
                || $request->query('salary_max')
                || $request->query('company_id');

            // Personalization: authenticated user with resume data
            // Use resume signals (job_title + skills) to build a weighted ts_rank ORDER BY.
            // Keeps the same $query chain so the response shape matches the normal feed exactly.
            if (!$hasExplicitFilters && $user && $user->isUser()) {
                $resume = \App\Models\Resume::where('user_id', $user->id)
                    ->select('job_title', 'skills')
                    ->latest()
                    ->first();

                $resumeJobTitle = trim($resume?->job_title ?? '');
                $resumeSkills = collect($resume?->skills ?? [])->filter()->values()->toArray();
                $hasResumeData = $resumeJobTitle !== '' || !empty($resumeSkills);

                if ($hasResumeData) {
                    $tsvCol = "to_tsvector('english', title || ' ' || description)";
                    $ftParts = [];
                    $ftBindings = [];

                    // Job title gets highest weight (1.0)
                    if ($resumeJobTitle !== '') {
                        $titleTerms = collect(explode(' ', $resumeJobTitle))
                            ->map(fn($w) => preg_replace('/[^a-zA-Z0-9]/', '', $w))
                            ->filter()->map(fn($w) => "{$w}:*")->implode(' & ');
                        if ($titleTerms) {
                            $ftParts[] = "(1.0 * COALESCE(ts_rank({$tsvCol}, to_tsquery('english', ?)), 0))";
                            $ftBindings[] = $titleTerms;
                        }
                    }

                    // Skills get decreasing weights (0.7, 0.5, 0.3, …)
                    $skillWeights = [0.7, 0.5, 0.3, 0.2, 0.1];
                    foreach (array_slice($resumeSkills, 0, 5) as $i => $skill) {
                        $skillTerms = collect(explode(' ', $skill))
                            ->map(fn($w) => preg_replace('/[^a-zA-Z0-9]/', '', $w))
                            ->filter()->map(fn($w) => "{$w}:*")->implode(' & ');
                        if ($skillTerms) {
                            $w = $skillWeights[$i] ?? 0.1;
                            $ftParts[] = "({$w} * COALESCE(ts_rank({$tsvCol}, to_tsquery('english', ?)), 0))";
                            $ftBindings[] = $skillTerms;
                        }
                    }

                    if (!empty($ftParts)) {
                        $ftExpr = implode(' + ', $ftParts);
                        $query->selectRaw("job_postings.*, ({$ftExpr}) AS relevance_score", $ftBindings);
                        $isPersonalized = true;
                    }
                }
            }

            // Personalization: guest or auth user with no resume data
            // Apply preference as a soft ORDER BY boost — does NOT filter/restrict results.
            // Preferences are ordered most-recent-first (index 0 = latest).
            // Each preference phrase gets a decreasing weight so the most recent
            // preference always scores highest and surfaces first.
            if (!$hasExplicitFilters && !$isPersonalized && $guestPrefs = $request->query('guest_preferences')) {
                // Split into individual phrases (comma-separated, most recent = first)
                $prefPhrases = collect(explode(',', $guestPrefs))
                    ->map(fn($t) => trim($t))
                    ->filter()
                    ->values();

                // Build a valid tsquery string per phrase.
                // Words within a phrase are joined with & (AND) for accurate title matching.
                // e.g. "Junior Account Officer" → "Junior:* & Account:* & Officer:*"
                $phraseTerms = $prefPhrases->map(function ($phrase) {
                    return collect(explode(' ', $phrase))
                        ->map(fn($w) => preg_replace('/[^a-zA-Z0-9]/', '', $w))
                        ->filter()
                        ->map(fn($w) => "{$w}:*")
                        ->implode(' & ');
                })->filter()->values();

                if ($phraseTerms->isNotEmpty()) {
                    // Decreasing weights: most recent preference scores highest
                    $weights = [1.0, 0.7, 0.5, 0.3, 0.2];
                    $tsvCol = "to_tsvector('english', title || ' ' || description)";

                    $aiEnabled = Setting::get('ai_enabled', true);
                    $prefEmbedding = $aiEnabled ? $this->tryGetEmbedding($guestPrefs) : null;

                    if ($prefEmbedding) {
                        // Vector signal (0.6) + weighted full-text signal (0.4)
                        $vectorLiteral = '[' . implode(',', $prefEmbedding) . ']';
                        $ftParts = [];
                        $ftBindings = [];
                        foreach ($phraseTerms as $i => $terms) {
                            $w = $weights[$i] ?? 0.1;
                            $ftParts[] = "({$w} * COALESCE(ts_rank({$tsvCol}, to_tsquery('english', ?)), 0))";
                            $ftBindings[] = $terms;
                        }
                        $ftExpr = implode(' + ', $ftParts);
                        $query->selectRaw("
                            job_postings.*,
                            (0.6 * (1 - (vector_description <=> ?::vector)) + 0.4 * ({$ftExpr})) AS relevance_score
                        ", array_merge([$vectorLiteral], $ftBindings));
                    } else {
                        // Full-text only: weighted sum across phrases
                        $ftParts = [];
                        $ftBindings = [];
                        foreach ($phraseTerms as $i => $terms) {
                            $w = $weights[$i] ?? 0.1;
                            $ftParts[] = "({$w} * COALESCE(ts_rank({$tsvCol}, to_tsquery('english', ?)), 0))";
                            $ftBindings[] = $terms;
                        }
                        $ftExpr = implode(' + ', $ftParts);
                        $query->selectRaw("job_postings.*, ({$ftExpr}) AS relevance_score", $ftBindings);
                    }

                    $isPersonalized = true;
                }
            }

            // --- Hybrid Search ---
            if ($q = $request->query('q')) {
                $aiEnabled = Setting::get('ai_enabled', true);
                $embedding = $aiEnabled ? $this->tryGetEmbedding($q) : null;

                // Sanitize for tsquery — use OR (|) so ANY matching word returns results,
                // preventing zero-result queries when only one term is indexed.
                $terms = collect(explode(' ', $q))
                    ->filter()
                    ->map(fn($t) => preg_replace('/[^a-zA-Z0-9]/', '', $t))
                    ->filter()
                    ->map(fn($t) => "{$t}:*")
                    ->implode(' | ');

                if ($embedding) {
                    $relevanceActive = true;
                    $vectorLiteral = '[' . implode(',', $embedding) . ']';
                    $query->selectRaw("
                        job_postings.*,
                        (
                            0.6 * (1 - (vector_description <=> ?::vector)) +
                            0.4 * ts_rank(
                                to_tsvector('english', title || ' ' || description),
                                to_tsquery('english', ?)
                            )
                        ) AS relevance_score
                    ", [$vectorLiteral, $terms ?: $q])
                        ->where(function ($sub) use ($q, $terms) {
                            // Vector semantic match
                            $sub->whereNotNull('vector_description')
                                // Full-text match (OR-based, very flexible)
                                ->orWhere(function ($ft) use ($q, $terms) {
                                if ($terms) {
                                    $ft->whereRaw("to_tsvector('english', title || ' ' || description) @@ to_tsquery('english', ?)", [$terms]);
                                }
                            })
                                // Keyword fallback always active
                                ->orWhere('title', 'ILIKE', "%{$q}%")
                                ->orWhere('description', 'ILIKE', "%{$q}%");
                        });
                } else {
                    $query->where(function ($sub) use ($q, $terms) {
                        if ($terms) {
                            $sub->whereRaw("to_tsvector('english', title || ' ' || description) @@ to_tsquery('english', ?)", [$terms]);
                        }
                        $sub->orWhere('title', 'ILIKE', "%{$q}%")
                            ->orWhere('description', 'ILIKE', "%{$q}%");
                    });
                }
            }

            if ($categoryId = $request->query('category_id')) {
                $allIds = [$categoryId];
                $toCheck = [$categoryId];
                while (!empty($toCheck)) {
                    $children = \App\Models\Category::whereIn('parent_id', $toCheck)->pluck('id')->toArray();
                    if (!empty($children)) {
                        $allIds = array_merge($allIds, $children);
                        $toCheck = $children;
                    } else {
                        $toCheck = [];
                    }
                }
                $query->whereIn('category_id', $allIds);
            }

            if ($location = $request->query('location')) {
                $query->where('location', 'ILIKE', "%{$location}%");
            }

            if ($type = $request->query('type')) {
                $query->where('type', $type);
            }

            $currencyService = app(\App\Services\CurrencyService::class);
            $visitorCurrency = $currencyService->detectVisitorCurrency($request);

            if ($salaryMin = $request->query('salary_min')) {
                $minUsd = $currencyService->convertToUsd((float) $salaryMin, $visitorCurrency);
                $query->whereRaw("(salary_metadata->>'min_usd')::numeric >= ?", [$minUsd]);
            }

            if ($salaryMax = $request->query('salary_max')) {
                $maxUsd = $currencyService->convertToUsd((float) $salaryMax, $visitorCurrency);
                $query->whereRaw("(salary_metadata->>'max_usd')::numeric <= ?", [$maxUsd]);
            }

            if ($companyId = $request->query('company_id')) {
                $query->where('company_id', $companyId);
            }

            // --- Sorting ---
            $sort = $request->query('sort', 'newest');

            // Promotion priority score: featured (3) > promoted (2) > pinned (1) > organic (0).
            // Only considers promotions that have not yet expired.
            $promotionPriority = "
                CASE
                    WHEN is_homepage_featured = true
                         AND (promotion_ends_at IS NULL OR promotion_ends_at > NOW()) THEN 3
                    WHEN is_promoted = true
                         AND (promotion_ends_at IS NULL OR promotion_ends_at > NOW()) THEN 2
                    WHEN is_pinned = true THEN 1
                    ELSE 0
                END
            ";

            // Promotion priority always prepended — higher-tier payers surface first regardless
            // of the user's chosen sort preference.
            $query->orderByRaw("({$promotionPriority}) DESC");

            // If we have a relevance score from hybrid search, apply it next (within the same tier).
            if ((isset($relevanceActive) || $isPersonalized) && $sort === 'newest') {
                $query->orderByDesc('relevance_score');
            }

            switch ($sort) {
                case 'oldest':
                    $query->orderBy('created_at', 'asc');
                    break;
                case 'salary_high':
                    $query->orderByRaw("(salary_metadata->>'max_usd')::numeric DESC NULLS LAST");
                    break;
                case 'salary_low':
                    $query->orderByRaw("(salary_metadata->>'min_usd')::numeric ASC NULLS LAST");
                    break;
                case 'newest':
                default:
                    $query->orderByDesc('created_at');
                    break;
            }

            $results = $query->paginate(15);


            // --- Analytics: Log Search Query ---
            if ($q = $request->query('q')) {
                SearchQueryLog::create([
                    'user_id' => $request->user()?->id,
                    'query' => $q,
                    'results_count' => $results['total'] ?? 0,
                    'location' => $request->query('location'),
                    'metadata' => [
                        'category_id' => $request->query('category_id'),
                        'filters' => $request->only(['type', 'salary_min', 'salary_max']),
                        'ip' => $request->ip(),
                        'user_agent' => $request->userAgent(),
                    ]
                ]);
            }

            $response = $results->toArray();
            $response['personalized'] = $isPersonalized;

            return response()->json($response);
        } catch (\Exception $e) {
            Log::error('JobController@index failed: ' . $e->getMessage(), [
                'filters' => $request->all(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'error' => 'Failed to fetch jobs',
                'details' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * GET /api/jobs/{slug}
     */
    public function show(Request $request, string $slug)
    {
        try {
            $jobQuery = JobPosting::with(['category', 'company', 'country', 'state', 'city', 'activePromotions.promotionPackage'])
                ->where('slug', $slug)
                ->where('is_active', true);

            // Allow admins to view pending/unapproved jobs
            $user = auth('sanctum')->user();

            if (
                !$user ||
                !in_array($user->roleName(), ['admin', 'superadmin'])
            ) {
                $jobQuery->where('status', 'approved');
            }

            $job = $jobQuery->firstOrFail();

            // Add has_applied flag if user is authenticated
            $hasApplied = false;
            if ($user = $request->user('sanctum')) {
                $hasApplied = JobApplication::where('job_posting_id', $job->id)
                    ->where('user_id', $user->id)
                    ->exists();
            }

            $jobData = $job->toArray();
            $jobData['has_applied'] = $hasApplied;
            
            // Add has_admin_contact and hide the actual contact array
            $jobData['has_admin_contact'] = !empty($jobData['admin_sourced_contact']);
            unset($jobData['admin_sourced_contact']);

            return response()->json($jobData);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Job not found'], 404);
        } catch (\Exception $e) {
            Log::error('JobController@show failed: ' . $e->getMessage(), ['slug' => $slug]);

            return response()->json([
                'error' => 'Failed to fetch job',
                'details' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * GET /api/jobs/featured
     * Returns active homepage-featured jobs (paid tier) for the dedicated featured strip.
     * Only returns jobs whose promotion has not expired.
     */
    public function featured()
    {
        try {
            $jobs = JobPosting::with(['category', 'company', 'activePromotions.promotionPackage'])
                ->where('status', 'approved')
                ->where('is_active', true)
                ->where('is_homepage_featured', true)
                ->where(function ($q) {
                    // Either no expiry set, or expiry is in the future
                    $q->whereNull('promotion_ends_at')
                        ->orWhere('promotion_ends_at', '>', now());
                })
                ->orderBy('promotion_ends_at', 'asc') // Jobs expiring soonest surface first (oldest payers keep position)
                ->limit(6)
                ->get();

            return response()->json($jobs);
        } catch (\Exception $e) {
            Log::error('JobController@featured failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch featured jobs'], 500);
        }
    }

    /**
     * GET /api/jobs/featured-grouped
     * Returns active featured jobs grouped into Tech, Finance, Marketing, and Others.
     * Sorting is fully handled in the backend by promotion_ends_at ascending.
     */
    public function featuredGrouped()
    {
        try {
            // Define keywords for the three main groups to match categories
            $techKeywords = ['tech', 'dev', 'design', 'software', 'engineer', 'data', 'product', 'it', 'programming', 'develop'];
            $financeKeywords = ['finance', 'account', 'bank', 'invest', 'tax', 'audit'];
            $marketingKeywords = ['marketing', 'sales', 'growth', 'content', 'seo', 'brand', 'social'];

            // 1. Gather all category IDs for Tech (matching keywords + recursive children lookup)
            $techCategoryIds = Category::where(function ($q) use ($techKeywords) {
                foreach ($techKeywords as $kw) {
                    $q->orWhere('name', 'ILIKE', '%' . $kw . '%');
                }
            })->pluck('id')->toArray();
            $allTechCategoryIds = $techCategoryIds;
            $toCheck = $techCategoryIds;
            while (!empty($toCheck)) {
                $children = Category::whereIn('parent_id', $toCheck)->pluck('id')->toArray();
                if (!empty($children)) {
                    $newChildren = array_diff($children, $allTechCategoryIds);
                    if (!empty($newChildren)) {
                        $allTechCategoryIds = array_merge($allTechCategoryIds, $newChildren);
                        $toCheck = $newChildren;
                    } else {
                        $toCheck = [];
                    }
                } else {
                    $toCheck = [];
                }
            }

            // 2. Gather all category IDs for Finance (matching keywords + recursive children lookup)
            $financeCategoryIds = Category::where(function ($q) use ($financeKeywords) {
                foreach ($financeKeywords as $kw) {
                    $q->orWhere('name', 'ILIKE', '%' . $kw . '%');
                }
            })->pluck('id')->toArray();
            $allFinanceCategoryIds = $financeCategoryIds;
            $toCheck = $financeCategoryIds;
            while (!empty($toCheck)) {
                $children = Category::whereIn('parent_id', $toCheck)->pluck('id')->toArray();
                if (!empty($children)) {
                    $newChildren = array_diff($children, $allFinanceCategoryIds);
                    if (!empty($newChildren)) {
                        $allFinanceCategoryIds = array_merge($allFinanceCategoryIds, $newChildren);
                        $toCheck = $newChildren;
                    } else {
                        $toCheck = [];
                    }
                } else {
                    $toCheck = [];
                }
            }

            // 3. Gather all category IDs for Marketing (matching keywords + recursive children lookup)
            $marketingCategoryIds = Category::where(function ($q) use ($marketingKeywords) {
                foreach ($marketingKeywords as $kw) {
                    $q->orWhere('name', 'ILIKE', '%' . $kw . '%');
                }
            })->pluck('id')->toArray();
            $allMarketingCategoryIds = $marketingCategoryIds;
            $toCheck = $marketingCategoryIds;
            while (!empty($toCheck)) {
                $children = Category::whereIn('parent_id', $toCheck)->pluck('id')->toArray();
                if (!empty($children)) {
                    $newChildren = array_diff($children, $allMarketingCategoryIds);
                    if (!empty($newChildren)) {
                        $allMarketingCategoryIds = array_merge($allMarketingCategoryIds, $newChildren);
                        $toCheck = $newChildren;
                    } else {
                        $toCheck = [];
                    }
                } else {
                    $toCheck = [];
                }
            }

            // Base query for active, approved featured and pinned jobs
            $baseFeaturedQuery = JobPosting::with(['category', 'company', 'activePromotions.promotionPackage'])
                ->where('status', 'approved')
                ->where('is_active', true)
                ->where(function ($q) {
                    $q->where('is_homepage_featured', true)
                        ->orWhere('is_pinned', true);
                })
                ->orderBy('promotion_ends_at', 'asc')
                ->orderBy('created_at', 'desc');

            // Fetch up to 50 jobs for each category group
            $techJobs = (clone $baseFeaturedQuery)
                ->whereIn('category_id', $allTechCategoryIds)
                ->limit(50)
                ->get();

            $financeJobs = (clone $baseFeaturedQuery)
                ->whereIn('category_id', $allFinanceCategoryIds)
                ->limit(50)
                ->get();

            $marketingJobs = (clone $baseFeaturedQuery)
                ->whereIn('category_id', $allMarketingCategoryIds)
                ->limit(50)
                ->get();

            // Gather all grouped category IDs to exclude them from the Others tab
            $allGroupedCategoryIds = array_merge($allTechCategoryIds, $allFinanceCategoryIds, $allMarketingCategoryIds);

            // Fetch up to 50 featured jobs for "Others" (excluding already grouped ones)
            $othersJobs = (clone $baseFeaturedQuery)
                ->where(function ($q) use ($allGroupedCategoryIds) {
                    $q->whereNotIn('category_id', $allGroupedCategoryIds)
                        ->orWhereNull('category_id');
                })
                ->limit(50)
                ->get();

            $data = [
                'tech' => $techJobs,
                'finance' => $financeJobs,
                'marketing' => $marketingJobs,
                'others' => $othersJobs,
            ];
            // \Log::info('Featured grouped jobs fetched successfully', [
            //     'tech_count' => $techJobs->count(),
            //     'finance_count' => $financeJobs->count(),
            //     'marketing_count' => $marketingJobs->count(),
            //     'others_count' => $othersJobs->count(),
            // ]);

            return response()->json($data);
        } catch (\Exception $e) {
            Log::error('JobController@featuredGrouped failed: ' . $e->getMessage());
            return response()->json([
                'error' => 'Failed to fetch featured grouped jobs',
                'details' => $e->getMessage()
            ], 500);
        }
    }



    /**
     * GET /api/jobs/latest-grouped
     * Returns the most recent active & approved jobs grouped into Tech, Finance, Marketing, and Others.
     * Unlike featured-grouped, this does NOT require is_homepage_featured or is_pinned flags.
     */
    public function latestGrouped()
    {
        try {
            $techKeywords = ['tech', 'dev', 'design', 'software', 'engineer', 'data', 'product', 'it', 'programming', 'develop'];
            $financeKeywords = ['finance', 'account', 'bank', 'invest', 'tax', 'audit'];
            $marketingKeywords = ['marketing', 'sales', 'growth', 'content', 'seo', 'brand', 'social'];

            // Helper to build recursive category ID list
            $getCategoryIds = function (array $keywords) {
                $ids = Category::where(function ($q) use ($keywords) {
                    foreach ($keywords as $kw) {
                        $q->orWhere('name', 'ILIKE', '%' . $kw . '%');
                    }
                })->pluck('id')->toArray();
                $all = $ids;
                $toCheck = $ids;
                while (!empty($toCheck)) {
                    $children = Category::whereIn('parent_id', $toCheck)->pluck('id')->toArray();
                    $newChildren = array_diff($children, $all);
                    if (!empty($newChildren)) {
                        $all = array_merge($all, $newChildren);
                        $toCheck = $newChildren;
                    } else {
                        break;
                    }
                }
                return $all;
            };

            $allTechCategoryIds = $getCategoryIds($techKeywords);
            $allFinanceCategoryIds = $getCategoryIds($financeKeywords);
            $allMarketingCategoryIds = $getCategoryIds($marketingKeywords);

            $baseQuery = JobPosting::with(['category', 'company', 'activePromotions.promotionPackage'])
                ->where('status', 'approved')
                ->where('is_active', true)
                ->orderBy('created_at', 'desc');

            $techJobs = (clone $baseQuery)
                ->whereIn('category_id', $allTechCategoryIds)
                ->limit(20)
                ->get();

            $financeJobs = (clone $baseQuery)
                ->whereIn('category_id', $allFinanceCategoryIds)
                ->limit(20)
                ->get();

            $marketingJobs = (clone $baseQuery)
                ->whereIn('category_id', $allMarketingCategoryIds)
                ->limit(20)
                ->get();

            $allGroupedCategoryIds = array_merge($allTechCategoryIds, $allFinanceCategoryIds, $allMarketingCategoryIds);

            $othersJobs = (clone $baseQuery)
                ->where(function ($q) use ($allGroupedCategoryIds) {
                    $q->whereNotIn('category_id', $allGroupedCategoryIds)
                        ->orWhereNull('category_id');
                })
                ->limit(20)
                ->get();

            return response()->json([
                'tech'      => $techJobs,
                'finance'   => $financeJobs,
                'marketing' => $marketingJobs,
                'others'    => $othersJobs,
            ]);
        } catch (\Exception $e) {
            Log::error('JobController@latestGrouped failed: ' . $e->getMessage());
            return response()->json([
                'error'   => 'Failed to fetch latest grouped jobs',
                'details' => $e->getMessage(),
            ], 500);
        }
    }


    /**
     * GET /api/jobs/stats
     * Returns total active jobs and jobs posted in the last 24 hours.
     */
    public function stats()
    {
        try {
            $total = JobPosting::where('status', 'approved')->where('is_active', true)->count();
            $newToday = JobPosting::where('status', 'approved')
                ->where('is_active', true)
                ->where('created_at', '>=', now()->subDay())
                ->count();

            return response()->json([
                'total' => $total,
                'new_today' => $newToday,
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch stats'], 500);
        }
    }

    /**
     * GET /api/jobs/pinned
     */
    public function pinned(Request $request)
    {
        try {
            $query = JobPosting::with(['category', 'company'])
                ->where('status', 'approved')
                ->where('is_active', true)
                ->where('is_pinned', true);

            if ($excludeSlug = $request->query('exclude_slug')) {
                $query->where('slug', '!=', $excludeSlug);
            }

            $jobs = $query->latest()
                ->limit(5)
                ->get();

            return response()->json($jobs);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch pinned jobs'], 500);
        }
    }

    /**
     * GET /api/jobs/{slug}/related
     */
    public function related(string $slug)
    {
        try {
            $job = JobPosting::with('category')->where('slug', $slug)->firstOrFail();

            $categoryIds = $job->category->getRelatedBranchIds();

            $jobs = JobPosting::with(['category', 'company'])
                ->where('status', 'approved')
                ->where('is_active', true)
                ->where('id', '!=', $job->id)
                ->whereIn('category_id', $categoryIds)
                ->latest()
                ->limit(10)
                ->get();

            return response()->json($jobs);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch related jobs'], 500);
        }
    }

    /**
     * Attempt to generate an embedding vector for the search query.
     * Returns null gracefully if no embedding provider is configured.
     */
    private function tryGetEmbedding(string $query): ?array
    {
        try {
            $aiService = app(AiService::class);
            return $aiService->generateEmbedding($query);
        } catch (\Exception $e) {
            Log::warning('Embedding generation skipped, falling back to full-text: ' . $e->getMessage());
            return null;
        }
    }
}
