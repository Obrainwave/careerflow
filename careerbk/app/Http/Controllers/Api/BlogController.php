<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BlogPost;
use App\Models\BlogComment;
use App\Models\BlogPostVisit;
use App\Models\Setting;
use App\Mail\NewPendingCommentAdmin;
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
            $query = BlogPost::with(['category', 'author'])
                ->where('status', 'published');

            // --- Hybrid Search ---
            if ($q = $request->query('q')) {
                $embedding = $this->tryGetEmbedding($q);

                // Sanitize for tsquery — use OR (|) so ANY matching word returns results.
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
                            // Vector semantic match
                            $sub->whereNotNull('vector_description')
                                // Full-text match (OR-based)
                                ->orWhere(function ($ft) use ($q, $terms) {
                                    if ($terms) {
                                        $ft->whereRaw("to_tsvector('english', title || ' ' || content) @@ to_tsquery('english', ?)", [$terms]);
                                    }
                                })
                                // Keyword fallback always active
                                ->orWhere('title', 'ILIKE', "%{$q}%")
                                ->orWhere('content', 'ILIKE', "%{$q}%");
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
                $allIds = \Illuminate\Support\Facades\DB::select("
                    WITH RECURSIVE cat_tree AS (
                        SELECT id FROM categories WHERE id = ?
                        UNION ALL
                        SELECT c.id FROM categories c
                        INNER JOIN cat_tree ct ON ct.id = c.parent_id
                    )
                    SELECT id FROM cat_tree
                ", [$categoryId]);
                $allIds = collect($allIds)->pluck('id')->toArray();
                $query->whereIn('category_id', $allIds);
            }

            // Personalization: stored preferences
            $hasExplicitFilters = $request->query('q') || $request->query('category_id');
            $isPersonalized = isset($relevanceActive);

            if (!$hasExplicitFilters && !$isPersonalized && $blogPrefs = $request->query('blog_preferences')) {
                $prefPhrases = collect(explode(',', $blogPrefs))
                    ->map(fn($t) => trim($t))
                    ->filter()
                    ->values();

                $phraseTerms = $prefPhrases->map(function ($phrase) {
                    return collect(explode(' ', $phrase))
                        ->map(fn($w) => preg_replace('/[^a-zA-Z0-9]/', '', $w))
                        ->filter()
                        ->map(fn($w) => "{$w}:*")
                        ->implode(' | ');
                })->filter()->values();

                if ($phraseTerms->isNotEmpty()) {
                    $weights = [1.0, 0.7, 0.5, 0.3, 0.2];
                    $tsvCol = "to_tsvector('english', title || ' ' || content)";

                    $aiEnabled = \App\Models\Setting::get('ai_enabled', true);
                    $prefEmbedding = $aiEnabled ? $this->tryGetEmbedding($blogPrefs) : null;

                    if ($prefEmbedding) {
                        $vectorLiteral = '[' . implode(',', $prefEmbedding) . ']';
                        $ftParts = [];
                        $ftBindings = [];
                        foreach ($phraseTerms as $i => $terms) {
                            $w = $weights[$i] ?? 0.1;
                            $ftParts[] = "({$w} * COALESCE(ts_rank({$tsvCol}, to_tsquery('english', ?)), 0))";
                            $ftBindings[] = $terms;
                        }
                        $ftExpr = implode(' + ', $ftParts);

                        array_unshift($ftBindings, $vectorLiteral);
                        $query->selectRaw("
                            blog_posts.*,
                            (
                                0.6 * (1 - (vector_description <=> ?::vector)) +
                                0.4 * ({$ftExpr})
                            ) AS relevance_score
                        ", $ftBindings);
                        $relevanceActive = true;
                    } else {
                        $ftParts = [];
                        $ftBindings = [];
                        foreach ($phraseTerms as $i => $terms) {
                            $w = $weights[$i] ?? 0.1;
                            $ftParts[] = "({$w} * COALESCE(ts_rank({$tsvCol}, to_tsquery('english', ?)), 0))";
                            $ftBindings[] = $terms;
                        }

                        if (!empty($ftParts)) {
                            $ftExpr = implode(' + ', $ftParts);
                            $query->selectRaw("blog_posts.*, ({$ftExpr}) AS relevance_score", $ftBindings);
                            $relevanceActive = true;
                        }
                    }
                }
            }

            // --- Sorting ---
            $sort = $request->query('sort');

            $query->withCount('visits')
                ->withSum('visits', 'views');

            if (isset($relevanceActive) && (!$sort || $sort === 'newest')) {
                $query->orderByDesc('relevance_score');
            } elseif ($sort === 'oldest') {
                $query->orderBy('updated_at', 'asc');
            } elseif ($sort === 'popular') {
                $query->orderByRaw('visits_sum_views DESC NULLS LAST, updated_at DESC');
            } else {
                // Default sorting is newest (updated_at desc)
                $query->orderBy('updated_at', 'desc');
            }

            $results = $query->paginate(15);

            // --- Analytics: Log Search Query ---
            if ($q = $request->query('q')) {
                SearchQueryLog::create([
                    'user_id' => $request->user()?->id,
                    'query' => $q,
                    'results_count' => $results->total(),
                    'location' => null,
                    'metadata' => [
                        'category_id' => $request->query('category_id'),
                        'flow' => 'blog',
                        'ip' => $request->ip(),
                        'user_agent' => $request->userAgent(),
                    ],
                ]);
            }

            return response()->json($results);
        } catch (\Exception $e) {
            Log::error('BlogController@index failed: ' . $e->getMessage(), [
                'filters' => $request->all(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'error' => 'Failed to fetch blog posts',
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
            $post = BlogPost::with(['category', 'author'])
                ->where('slug', $slug)
                ->where('status', 'published')
                ->firstOrFail();

            return response()->json($post);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Blog post not found'], 404);
        } catch (\Exception $e) {
            Log::error('BlogController@show failed: ' . $e->getMessage(), ['slug' => $slug]);

            return response()->json([
                'error' => 'Failed to fetch blog post',
                'details' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * GET /api/blog/{slug}/related
     */
    public function related(string $slug)
    {
        try {
            $post = BlogPost::with('category')->where('slug', $slug)->firstOrFail();

            $categoryIds = $post->category->getRelatedBranchIds();

            $posts = BlogPost::select('id', 'title', 'slug', 'category_id')->with(['category'])
                ->where('status', 'published')
                ->where('id', '!=', $post->id)
                ->whereIn('category_id', $categoryIds)
                ->latest()
                ->limit(10)
                ->get();

            // \Log::info($posts);

            return response()->json($posts);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch related posts'], 500);
        }
    }

    /**
     * GET /api/blog/{slug}/adjacent
     *
     * Returns the immediately previous and next published post in the same
     * category branch (includes parent + all descendants), ordered by ID
     * (database insertion order).
     */
    public function adjacent(string $slug)
    {
        try {
            $post = BlogPost::with('category')
                ->where('slug', $slug)
                ->where('status', 'published')
                ->firstOrFail();

            // Build the full category branch (parent + all children) exactly as
            // the related() endpoint does, so posts with sub-category IDs are
            // treated as being in the same category family.
            $categoryIds = $post->category
                ? $post->category->getBranchIds()
                : ($post->category_id ? [$post->category_id] : []);

            $baseQuery = function () use ($categoryIds) {
                $q = BlogPost::select('id', 'title', 'slug', 'image', 'metadata', 'excerpt', 'category_id')
                    ->with('category')
                    ->where('status', 'published');

                if (!empty($categoryIds)) {
                    $q->whereIn('category_id', $categoryIds);
                }

                return $q;
            };

            // Previous: highest ID still less than current, within category branch
            $previous = $baseQuery()
                ->where('id', '<', $post->id)
                ->orderBy('id', 'desc')
                ->first();

            // Next: lowest ID still greater than current, within category branch
            $next = $baseQuery()
                ->where('id', '>', $post->id)
                ->orderBy('id', 'asc')
                ->first();

            return response()->json([
                'previous' => $previous,
                'next' => $next,
            ]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Blog post not found'], 404);
        } catch (\Exception $e) {
            Log::error('BlogController@adjacent failed: ' . $e->getMessage(), ['slug' => $slug]);
            return response()->json(['error' => 'Failed to fetch adjacent posts'], 500);
        }
    }

    /**
     * GET /api/blog/{slug}/comments
     */
    public function comments(Request $request, string $slug)
    {
        try {
            $post = BlogPost::where('slug', $slug)->firstOrFail();

            $query = BlogComment::with('user.settings')
                ->where('blog_post_id', $post->id);

            // If user logged in, show approved + their own pending. Otherwise, just approved.
            if ($user = $request->user('sanctum')) {
                $query->where(function ($q) use ($user) {
                    $q->where('is_approved', true)
                        ->orWhere('user_id', $user->id);
                });
            } else {
                $query->where('is_approved', true);
            }

            $comments = $query->orderBy('created_at', 'desc')->get();

            // Transform to include user avatar based on settings
            $comments->transform(function ($comment) {
                if ($comment->user) {
                    $showImage = $comment->user->settings->preferences['show_image_in_comments'] ?? true;
                    $comment->display_name = $comment->user->name;
                    $comment->display_avatar = $showImage ? $comment->user->avatar : null;
                } else {
                    $comment->display_name = $comment->name;
                    $comment->display_avatar = null;
                }
                return $comment;
            });

            return response()->json($comments);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Blog post not found'], 404);
        } catch (\Exception $e) {
            Log::error('BlogController@comments failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch comments'], 500);
        }
    }

    /**
     * POST /api/blog/{slug}/comments
     */
    public function storeComment(Request $request, string $slug)
    {
        try {
            $post = BlogPost::where('slug', $slug)->where('status', 'published')->firstOrFail();

            $user = $request->user('sanctum');

            if ($user) {
                $request->validate([
                    'content' => 'required|string|max:1000'
                ]);
            } else {
                $request->validate([
                    'name' => 'required|string|max:100',
                    'email' => 'required|email|max:100',
                    'content' => 'required|string|max:1000'
                ]);
            }

            $comment = new BlogComment();
            $comment->blog_post_id = $post->id;
            $comment->content = $request->input('content');

            if ($user) {
                $comment->user_id = $user->id;
                $comment->is_approved = true;
            } else {
                $comment->name = $request->input('name');
                $comment->email = $request->input('email');
                $comment->is_approved = false;
            }

            $comment->save();

            if (!$user) {
                // Send email to admin
                try {
                    $adminEmail = Setting::get('admin_email', env('ADMIN_EMAIL', 'admin@careerflow.com'));
                    if ($adminEmail) {
                        \Illuminate\Support\Facades\Mail::to($adminEmail)->send(new NewPendingCommentAdmin($comment));
                    }
                } catch (\Exception $e) {
                    Log::error('Failed to send admin notification for new comment: ' . $e->getMessage());
                }
            }

            // Return transformed comment
            if ($user) {
                $showImage = $user->settings->preferences['show_image_in_comments'] ?? true;
                $comment->display_name = $user->name;
                $comment->display_avatar = $showImage ? $user->avatar : null;
            } else {
                $comment->display_name = $comment->name;
                $comment->display_avatar = null;
            }

            return response()->json([
                'success' => true,
                'comment' => $comment,
                'message' => $user ? 'Comment posted successfully.' : 'Comment submitted and is awaiting admin approval.'
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['error' => $e->errors()], 422);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Blog post not found'], 404);
        } catch (\Exception $e) {
            Log::error('BlogController@storeComment failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to store comment'], 500);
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
                if ($visit->exists) {
                    $visit->views = ($visit->views ?? 1) + 1;
                } else {
                    $visit->views = 1;
                }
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
