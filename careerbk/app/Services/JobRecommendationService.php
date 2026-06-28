<?php

namespace App\Services;

use App\Models\JobApplication;
use App\Models\JobPosting;
use App\Models\Resume;
use Illuminate\Support\Collection;

class JobRecommendationService
{
    /**
     * Get recommended jobs for a given user.
     *
     * Uses a multi-signal scoring engine:
     *   1. PostgreSQL full-text search (GIN index on title + description)
     *   2. Skills keyword overlap (ILIKE per skill)
     *   3. Job title / experience role title match
     *   4. Category affinity from prior applications
     *   5. Location proximity
     *   6. Recency bonus
     *
     * Falls back to latest active approved jobs when no resume data exists.
     *
     * @param  int   $userId           The candidate's user ID
     * @param  int   $limit            Max results to return (default 10)
     * @param  array $excludeJobIds    Extra job IDs to exclude (e.g. already shown)
     * @param  bool  $excludeApplied   Whether to exclude already-applied jobs (default true)
     * @return Collection              Formatted job recommendations
     */
    public function getRecommendations(
        int $userId,
        int $limit = 10,
        array $excludeJobIds = [],
        bool $excludeApplied = true,
        ?string $candidateLocation = null
    ): Collection {
        // Gather IDs to exclude
        $alreadyAppliedIds = $excludeApplied
            ? JobApplication::where('user_id', $userId)->pluck('job_posting_id')->toArray()
            : [];

        $excludeAll = array_unique(array_merge($alreadyAppliedIds, $excludeJobIds));

        // Base query reused across all signals
        $baseQuery = JobPosting::where('is_active', true)
            ->where('status', 'approved')
            ->with(['company', 'category']);

        if (!empty($excludeAll)) {
            $baseQuery->whereNotIn('id', $excludeAll);
        }

        // Load latest resume for the candidate
        $resume = Resume::where('user_id', $userId)
            ->select('id', 'user_id', 'job_title', 'skills', 'summary', 'experience', 'location')
            ->latest()
            ->first();

        // Extract resume signals
        $skills    = collect($resume?->skills ?? [])->filter()->values()->toArray();
        $jobTitle  = trim($resume?->job_title ?? '');
        $expRoles  = collect($resume?->experience ?? [])
                        ->pluck('role')
                        ->filter()
                        ->unique()
                        ->values()
                        ->toArray();
        $location  = $candidateLocation ?? trim($resume?->location ?? '');

        $hasResumeData = !empty($skills) || $jobTitle !== '' || !empty($expRoles);

        if (!$hasResumeData) {
            // Fallback — no resume data, return latest jobs
            $jobs = (clone $baseQuery)->latest()->limit($limit)->get();
            return $this->formatJobs($jobs);
        }

        // ── Signal 1: PostgreSQL full-text search ────────────────────────────
        $searchTokens = array_unique(array_filter(array_merge(
            $skills,
            $jobTitle !== '' ? [$jobTitle] : [],
            $expRoles
        )));
        $ftPhrase = trim(implode(' ', array_map(
            fn($t) => preg_replace('/[^a-zA-Z0-9\s]/', '', $t),
            $searchTokens
        )));

        $ftResults = (clone $baseQuery)
            ->when($ftPhrase !== '', function ($q) use ($ftPhrase) {
                $q->whereRaw(
                    "to_tsvector('english', title || ' ' || description) @@ plainto_tsquery('english', ?)",
                    [$ftPhrase]
                )->orderByRaw(
                    "ts_rank(to_tsvector('english', title || ' ' || description), plainto_tsquery('english', ?)) DESC",
                    [$ftPhrase]
                );
            })
            ->limit($limit * 2)
            ->get();

        // ── Signal 2: Skills keyword pool ───────────────────────────────────
        $skillResults = collect();
        if (!empty($skills)) {
            $skillResults = (clone $baseQuery)
                ->where(function ($q) use ($skills) {
                    foreach ($skills as $skill) {
                        $q->orWhere('title', 'ILIKE', "%{$skill}%")
                          ->orWhere('description', 'ILIKE', "%{$skill}%");
                    }
                })
                ->limit($limit * 2)
                ->get();
        }

        // ── Signal 3: Job title / experience role title pool ────────────────
        $titleResults = collect();
        if ($jobTitle !== '') {
            $titleResults = (clone $baseQuery)
                ->where(function ($q) use ($jobTitle, $expRoles) {
                    $q->where('title', 'ILIKE', "%{$jobTitle}%");
                    foreach ($expRoles as $role) {
                        $q->orWhere('title', 'ILIKE', "%{$role}%");
                    }
                })
                ->limit($limit * 2)
                ->get();
        }

        // ── Signal 4: Category affinity ─────────────────────────────────────
        $preferredCategoryIds = JobApplication::where('user_id', $userId)
            ->join('job_postings', 'job_applications.job_posting_id', '=', 'job_postings.id')
            ->pluck('job_postings.category_id')
            ->countBy()
            ->sortDesc()
            ->keys()
            ->take(3)
            ->toArray();

        $categoryResults = collect();
        if (!empty($preferredCategoryIds)) {
            $categoryResults = (clone $baseQuery)
                ->whereIn('category_id', $preferredCategoryIds)
                ->latest()
                ->limit($limit)
                ->get();
        }

        // Merge all pools, deduplicate, then score
        $pool = $ftResults
            ->merge($skillResults)
            ->merge($titleResults)
            ->merge($categoryResults)
            ->unique('id');

        $scored = $pool->map(function ($job) use (
            $skills, $jobTitle, $expRoles, $location,
            $preferredCategoryIds, $ftResults
        ) {
            $score = 0;
            $haystack = strtolower($job->title . ' ' . $job->description);

            // Signal 1: Full-text match presence (+40)
            if ($ftResults->contains('id', $job->id)) {
                $score += 40;
            }

            // Signal 2: Skills overlap (+5 per skill, max +30)
            $skillHits = 0;
            foreach ($skills as $skill) {
                if (stripos($haystack, $skill) !== false) {
                    $skillHits++;
                }
            }
            $score += min($skillHits * 5, 30);

            // Signal 3: Job title / role match (+20 / +10)
            if ($jobTitle !== '' && stripos($haystack, $jobTitle) !== false) {
                $score += 20;
            }
            foreach ($expRoles as $role) {
                if (stripos($job->title, $role) !== false) {
                    $score += 10;
                    break;
                }
            }

            // Signal 4: Preferred category match (+15)
            if (in_array($job->category_id, $preferredCategoryIds)) {
                $score += 15;
            }

            // Signal 5: Location match (+10)
            $cityHint = explode(',', $location)[0] ?? '';
            if ($cityHint !== '' && $job->location &&
                stripos($job->location, $cityHint) !== false) {
                $score += 10;
            }

            // Signal 6: Recency bonus (+5 / +3 / +1)
            $daysOld = $job->created_at ? now()->diffInDays($job->created_at) : 999;
            if ($daysOld <= 3) {
                $score += 5;
            } elseif ($daysOld <= 7) {
                $score += 3;
            } elseif ($daysOld <= 14) {
                $score += 1;
            }

            $job->_score = $score;
            return $job;
        });

        $results = $scored
            ->sortByDesc(fn($j) => [$j->_score, $j->created_at?->timestamp ?? 0])
            ->take($limit)
            ->values();

        // Top-up with latest if pool is thin
        if ($results->count() < $limit) {
            $existingIds = $results->pluck('id')->toArray();
            $topUp = (clone $baseQuery)
                ->whereNotIn('id', array_merge($existingIds, $excludeAll))
                ->latest()
                ->limit($limit - $results->count())
                ->get();
            $results = $results->merge($topUp);
        }

        return $this->formatJobs($results);
    }

    /**
     * Format a collection of JobPosting models into the standard API shape.
     */
    public function formatJobs(Collection $jobs): Collection
    {
        return $jobs->map(function ($job) {
            $salary = 'Salary Negotiable';
            $meta = $job->salary_metadata;
            if ($meta && is_array($meta)) {
                $min = isset($meta['min']) && $meta['min']
                    ? '$' . number_format($meta['min'] / 1000, 0) . 'k'
                    : null;
                $max = isset($meta['max']) && $meta['max']
                    ? '$' . number_format($meta['max'] / 1000, 0) . 'k'
                    : null;
                if ($min && $max) {
                    $salary = "{$min} - {$max}";
                } elseif ($min) {
                    $salary = "{$min}+";
                }
            }

            return [
                'id'          => $job->id,
                'slug'        => $job->slug,
                'title'       => $job->title,
                'company'     => $job->company->name ?? 'Unknown Company',
                'location'    => $job->location,
                'salary'      => $salary,
                'logo'        => $job->company->logo ?? null,
                'category'    => $job->category?->name ?? null,
                'match_score' => isset($job->_score) ? (int) $job->_score : null,
            ];
        });
    }
}
