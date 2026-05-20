<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BlogPost;
use App\Models\BlogPostVisit;
use App\Models\SearchQueryLog;
use App\Services\AiService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class BlogController extends Controller
{
    /**
     * GET /api/blog
     *
     * Hybrid search: semantic vector search (pgvector cosine) + PostgreSQL full-text (GIN).
     * Falls back to full-text only when no embedding provider is active.
     *
     * Query params:
     *   q           – search query (triggers hybrid search)
     *   category_id – exact category filter
     *   sort        – newest (default) | oldest
     *   page        – pagination (default 10 per page)
     */
    public function index(Request $request)
    {
        try {
            $query = BlogPost::with('category')
                ->where('status', 'published');

            // --- Hybrid Search ---
            if ($q = $request->query('q')) {
                $embedding = $this->tryGetEmbedding($q);

                // Sanitize for tsquery (prefix matching)
                $terms = collect(explode(' ', $q))
                    ->filter()
                    ->map(fn($t) => preg_replace('/[^a-zA-Z0-9]/', '', $t))
                    ->filter()
                    ->map(fn($t) => "{$t}:*")
                    ->implode(' & ');

                if ($embedding) {
                    $relevanceActive = true;
                    $vectorLiteral = '[' . implode(',', $embedding) . ']';
                    $query->selectRaw("
                        blog_posts.*,
                        (
                            0.6 * (1 - (vector_description <=> ?::vector)) +
                            0.4 * ts_rank(
                                to_tsvector('english', title || ' ' || content),
                                to_tsquery('english', ?)
                            )
                        ) AS relevance_score
                    ", [$vectorLiteral, $terms ?: $q])
                    ->where(function ($sub) use ($q, $terms) {
                        $sub->whereNotNull('vector_description')
                            ->whereRaw("to_tsvector('english', title || ' ' || content) @@ to_tsquery('english', ?)", [$terms ?: $q])
                            ->orWhere('title', 'ILIKE', "%{$q}%");
                    });
                } else {
                    $query->where(function ($sub) use ($q, $terms) {
                        if ($terms) {
                            $sub->whereRaw(
                                "to_tsvector('english', title || ' ' || content) @@ to_tsquery('english', ?)",
                                [$terms]
                            );
                        }
                        $sub->orWhere('title', 'ILIKE', "%{$q}%")
                            ->orWhere('content', 'ILIKE', "%{$q}%");
                    });
                }
            }

            // --- Category filter ---
            if ($categoryId = $request->query('category_id')) {
                $query->where('category_id', $categoryId);
            }

            // --- Sorting ---
            $sort = $request->query('sort', 'newest');

            if (isset($relevanceActive) && $sort === 'newest') {
                $query->orderByDesc('relevance_score');
            }

            match ($sort) {
                'oldest' => $query->orderBy('created_at', 'asc'),
                default  => $query->orderByDesc('created_at'),
            };

            $results = $query->paginate(10);

            // --- Analytics: Log Search Query ---
            if ($q = $request->query('q')) {
                SearchQueryLog::create([
                    'user_id'       => $request->user()?->id,
                    'query'         => $q,
                    'results_count' => $results['total'] ?? 0,
                    'location'      => null,
                    'metadata'      => [
                        'category_id' => $request->query('category_id'),
                        'flow'        => 'blog',
                        'ip'          => $request->ip(),
                        'user_agent'  => $request->userAgent(),
                    ],
                ]);
            }

            return response()->json($results);
        } catch (\Exception $e) {
            Log::error('BlogController@index failed: ' . $e->getMessage(), [
                'filters' => $request->all(),
                'trace'   => $e->getTraceAsString(),
            ]);

            return response()->json([
                'error'   => 'Failed to fetch blog posts',
                'details' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * GET /api/blog/{slug}
     */
    public function show(string $slug)
    {
        try {
            $post = BlogPost::with('category')
                ->where('slug', $slug)
                ->where('status', 'published')
                ->firstOrFail();

            return response()->json($post);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Blog post not found'], 404);
        } catch (\Exception $e) {
            Log::error('BlogController@show failed: ' . $e->getMessage(), ['slug' => $slug]);

            return response()->json([
                'error'   => 'Failed to fetch blog post',
                'details' => $e->getMessage(),
            ], 500);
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
            Log::warning('Blog embedding generation skipped, falling back to full-text: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * POST /api/blog/{slug}/track
     *
     * Track client engagement telemetry: pageview, reading heartbeat, bounce state, and ad clicks.
     */
    public function track(Request $request, string $slug)
    {
        try {
            $post = BlogPost::where('slug', $slug)
                ->where('status', 'published')
                ->firstOrFail();

            $sessionId = $request->input('session_id');
            if (!$sessionId) {
                return response()->json(['error' => 'session_id is required'], 400);
            }

            $action = $request->input('action', 'view'); // view | heartbeat | ad_click

            $visit = BlogPostVisit::firstOrNew([
                'blog_post_id' => $post->id,
                'session_id' => $sessionId,
            ]);

            if ($action === 'view') {
                $visit->visitor_ip = $request->ip();
                $visit->referrer = $request->input('referrer');
                $visit->bounce = $visit->bounce ?? true; // defaults to true
            } elseif ($action === 'heartbeat') {
                $durationIncrement = (int) $request->input('duration', 10);
                $visit->read_duration = ($visit->read_duration ?? 0) + $durationIncrement;
                
                // If user reads for more than 15 seconds, mark bounce as false
                if ($visit->read_duration >= 15) {
                    $visit->bounce = false;
                }
            } elseif ($action === 'ad_click') {
                $visit->ad_clicked = true;
                $earnings = (float) $request->input('revenue', 0.25);
                $visit->ad_revenue = ($visit->ad_revenue ?? 0) + $earnings;
                $visit->bounce = false; // reading and clicking ad implies no bounce
            }

            $visit->save();

            return response()->json([
                'success' => true,
                'read_duration' => $visit->read_duration,
                'bounce' => $visit->bounce,
                'ad_clicked' => $visit->ad_clicked,
                'ad_revenue' => $visit->ad_revenue,
            ]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Blog post not found'], 404);
        } catch (\Exception $e) {
            Log::error('BlogController@track failed: ' . $e->getMessage(), ['slug' => $slug, 'request' => $request->all()]);
            return response()->json(['error' => 'Failed to track blog telemetry', 'details' => $e->getMessage()], 500);
        }
    }
}
