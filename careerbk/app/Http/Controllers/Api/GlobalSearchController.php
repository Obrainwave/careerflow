<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BlogPost;
use App\Models\Company;
use App\Models\Destination;
use App\Models\JobPosting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

/**
 * GlobalSearchController — fast typeahead endpoint for the public header search.
 *
 * Unlike the main /api/jobs and /api/blog endpoints, this endpoint:
 *  - Never calls the AI/embedding service (no network round-trips to OpenAI etc.)
 *  - Searches across jobs, blog posts, destinations, and companies in a single request
 *  - Returns a small, fixed result set (max 10 per type) for dropdown rendering
 *  - Uses ILIKE for reliable partial/case-insensitive matching
 *  - Adds full-text tsquery as an additional OR to improve recall
 *
 * GET /api/search?q=...
 */
class GlobalSearchController extends Controller
{
    public function __invoke(Request $request)
    {
        $q = trim($request->query('q', ''));

        if (strlen($q) < 2) {
            return response()->json([
                'jobs' => [],
                'blogs' => [],
                'destinations' => [],
                'companies' => [],
            ]);
        }

        // Build tsquery terms using OR so any matching word surfaces results.
        // E.g. "prompt" → "prompt:*", "ai tools" → "ai:* | tools:*"
        $terms = collect(explode(' ', $q))
            ->filter()
            ->map(fn($t) => preg_replace('/[^a-zA-Z0-9]/', '', $t))
            ->filter()
            ->map(fn($t) => "{$t}:*")
            ->implode(' | ');

        $jobs = [];
        $blogs = [];
        $destinations = [];
        $companies = [];

        // --- Jobs ---
        try {
            $jobs = JobPosting::with('company:id,name')
                ->where('status', 'approved')
                ->where('is_active', true)
                ->where(function ($sub) use ($q, $terms) {
                    $sub->where('title', 'ILIKE', "%{$q}%")
                        ->orWhere('description', 'ILIKE', "%{$q}%");

                    if ($terms) {
                        $sub->orWhereRaw(
                            "to_tsvector('english', title || ' ' || description) @@ to_tsquery('english', ?)",
                            [$terms]
                        );
                    }
                })
                ->orderByDesc('created_at')
                ->limit(10)
                ->get(['id', 'slug', 'title', 'location', 'company_id']);
        } catch (\Exception $e) {
            Log::error('GlobalSearchController jobs query failed: ' . $e->getMessage());
        }

        // --- Blog Posts ---
        try {
            $blogs = BlogPost::with('category:id,name')
                ->where('status', 'published')
                ->where(function ($sub) use ($q, $terms) {
                    $sub->where('title', 'ILIKE', "%{$q}%")
                        ->orWhere('excerpt', 'ILIKE', "%{$q}%")
                        ->orWhere('content', 'ILIKE', "%{$q}%");

                    if ($terms) {
                        $sub->orWhereRaw(
                            "to_tsvector('english', title || ' ' || COALESCE(excerpt, '') || ' ' || content) @@ to_tsquery('english', ?)",
                            [$terms]
                        );
                    }
                })
                ->orderByDesc('updated_at')
                ->limit(10)
                ->get(['id', 'slug', 'title', 'category_id']);
        } catch (\Exception $e) {
            Log::error('GlobalSearchController blogs query failed: ' . $e->getMessage());
        }

        // --- Destinations ---
        try {
            $destinations = Destination::where('is_active', true)
                ->where(function ($sub) use ($q) {
                    $sub->where('name', 'ILIKE', "%{$q}%")
                        ->orWhere('country', 'ILIKE', "%{$q}%")
                        ->orWhere('description', 'ILIKE', "%{$q}%")
                        ->orWhere('excerpt', 'ILIKE', "%{$q}%");
                })
                ->orderByDesc('created_at')
                ->limit(10)
                ->get(['id', 'slug', 'name', 'country']);
        } catch (\Exception $e) {
            Log::error('GlobalSearchController destinations query failed: ' . $e->getMessage());
        }

        // --- Companies ---
        try {
            $companies = Company::where(function ($sub) use ($q) {
                    $sub->where('name', 'ILIKE', "%{$q}%")
                        ->orWhere('website', 'ILIKE', "%{$q}%")
                        ->orWhere('description', 'ILIKE', "%{$q}%");
                })
                ->orderByDesc('created_at')
                ->limit(10)
                ->get(['id', 'slug', 'name', 'logo', 'website']);
        } catch (\Exception $e) {
            Log::error('GlobalSearchController companies query failed: ' . $e->getMessage());
        }

        return response()->json([
            'jobs' => $jobs,
            'blogs' => $blogs,
            'destinations' => $destinations,
            'companies' => $companies,
        ]);
    }
}
