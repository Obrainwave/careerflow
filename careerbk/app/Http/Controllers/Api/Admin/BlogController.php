<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\BlogPost;
use App\Models\ScrapingSession;
use App\Services\AiService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Storage;

class BlogController extends Controller
{
    /**
     * GET /api/admin/blogs
     */
    public function index(Request $request)
    {
        try {
            $query = BlogPost::with(['category', 'socialPosts', 'author'])
                ->withCount('visits')
                ->withSum('visits', 'views');

            $sort = $request->query('sort');
            if ($sort === 'views') {
                $query->orderByRaw('COALESCE(visits_sum_views, 0) desc, updated_at desc');
            } elseif ($sort === 'oldest') {
                $query->orderBy('updated_at', 'asc');
            } else {
                $query->orderBy('updated_at', 'desc');
            }

            if ($search = $request->query('search')) {
                $query->where(function ($q) use ($search) {
                    $q->where('title', 'ILIKE', "%{$search}%")
                      ->orWhere('excerpt', 'ILIKE', "%{$search}%")
                      ->orWhere('content', 'ILIKE', "%{$search}%");
                });
            }

            if ($categoryId = $request->query('category_id')) {
                $query->where('category_id', $categoryId);
            }

            if ($status = $request->query('status')) {
                $query->where('status', $status);
            }

            if ($sourceType = $request->query('source_type')) {
                $query->where('source_type', $sourceType);
            }

            $paginator = $query->paginate($request->query('per_page', 10));
            
            $stats = [
                'published' => BlogPost::where('status', 'published')->count(),
                'drafts' => BlogPost::where('status', 'draft')->count(),
                'guardian' => BlogPost::where('source_type', 'guardian')->count(),
            ];

            return response()->json(array_merge($paginator->toArray(), ['stats' => $stats]));
        } catch (\Exception $e) {
            Log::error('Admin\BlogController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch blog posts'], 500);
        }
    }
 
    /**
     * GET /api/admin/blogs/{id}
     */
    public function show($id)
    {
        try {
            $blog = BlogPost::with(['category', 'author'])->findOrFail($id);
            return response()->json($blog);
        } catch (\Exception $e) {
            Log::error('Admin\BlogController@show failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch blog post'], 500);
        }
    }

    /**
     * POST /api/admin/blogs
     */
    public function store(Request $request)
    {
        try {
            // Cast is_active to boolean
            if ($request->has('is_active')) {
                $request->merge(['is_active' => filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN)]);
            }

            $validated = $request->validate([
                'category_id' => 'required|exists:categories,id',
                'title' => 'required|string|max:255',
                'content' => 'required|string',
                'excerpt' => 'nullable|string',
                'status' => 'required|in:draft,published,archived',
                'author_name' => 'nullable|string|max:255',
                'author_id' => 'nullable|exists:authors,id',
                'reading_time' => 'nullable|integer',
                'is_active' => 'boolean',
                'image' => 'nullable|image|max:2048',
                'tags' => 'nullable|array',
                'tags.*' => 'string|max:50',
            ]);
 
            if ($request->hasFile('image')) {
                $path = $request->file('image')->store('blogs', 'public');
                $validated['image'] = Storage::url($path);
            }
 
            $validated['slug'] = Str::slug($validated['title']);
            $validated['source_type'] = 'internal';
 
            $blog = BlogPost::create($validated);
 
            return response()->json($blog, 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Admin\BlogController@store failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create blog post: ' . $e->getMessage()], 500);
        }
    }
 
    /**
     * PUT /api/admin/blogs/{id}
     */
    public function update(Request $request, $id)
    {
        try {
            // Cast is_active to boolean
            if ($request->has('is_active')) {
                $request->merge(['is_active' => filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN)]);
            }

            $blog = BlogPost::findOrFail($id);
 
            $validated = $request->validate([
                'category_id' => 'sometimes|required|exists:categories,id',
                'title' => 'sometimes|required|string|max:255',
                'content' => 'sometimes|required|string',
                'excerpt' => 'nullable|string',
                'status' => 'sometimes|required|in:draft,published,archived',
                'author_name' => 'nullable|string|max:255',
                'author_id' => 'nullable|exists:authors,id',
                'reading_time' => 'nullable|integer',
                'is_active' => 'boolean',
                'image' => 'nullable|image|max:2048',
                'source_type' => 'nullable|string',
                'tags' => 'nullable|array',
                'tags.*' => 'string|max:50',
            ]);
 
            if ($request->hasFile('image')) {
                if ($blog->image) {
                    $oldPath = Str::after($blog->image, 'storage/');
                    if ($oldPath && Storage::disk('public')->exists($oldPath)) {
                        Storage::disk('public')->delete($oldPath);
                    }
                }
                $path = $request->file('image')->store('blogs', 'public');
                $validated['image'] = Storage::url($path);
            }
 
            if (isset($validated['title'])) {
                $validated['slug'] = Str::slug($validated['title']);
            }
 
            $blog->update($validated);
 
            return response()->json($blog);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Admin\BlogController@update failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to update blog post: ' . $e->getMessage()], 500);
        }
    }
 
    /**
     * DELETE /api/admin/blogs/{id}
     */
    public function destroy($id)
    {
        try {
            $blog = BlogPost::findOrFail($id);
            
            if ($blog->image) {
                $oldPath = Str::after($blog->image, 'storage/');
                if ($oldPath && Storage::disk('public')->exists($oldPath)) {
                    Storage::disk('public')->delete($oldPath);
                }
            }

            $blog->delete();
 
            return response()->json(null, 204);
        } catch (\Exception $e) {
            Log::error('Admin\BlogController@destroy failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete blog post'], 500);
        }
    }
 
    /**
     * POST /api/admin/blogs/fetch
     */
    public function triggerFetch(Request $request)
    {
        try {
            $query = $request->input('query', 'career');
            $tag = $request->input('tag');
            $pages = $request->input('pages', 3);
 
            $session = ScrapingSession::create([
                'type' => 'blog',
                'status' => 'running',
                'total_targets' => 0, // Will be updated by the command
                'processed_targets' => 0
            ]);
 
            // Running in background using Artisan::queue for performance
            Artisan::queue('blog:ingest-guardian', [
                '--query' => $query,
                '--tag' => $tag,
                '--pages' => $pages,
                '--session-id' => $session->id
            ]);
 
            return response()->json([
                'message' => 'Blog fetch triggered successfully in the background.',
                'session' => $session
            ]);
        } catch (\Exception $e) {
            Log::error('Admin\BlogController@triggerFetch failed: ' . $e->getMessage());
            if (isset($session)) {
                $session->update(['status' => 'failed', 'completed_at' => now()]);
            }
            return response()->json(['error' => 'Failed to trigger blog fetch'], 500);
        }
    }
 
    public function getSessions()
    {
        try {
            return response()->json([
                'sessions' => ScrapingSession::where('type', 'blog')
                    ->whereIn('status', ['pending', 'running', 'completed', 'failed'])
                    ->latest()
                    ->limit(5)
                    ->get()
            ]);
        } catch (\Exception $e) {
            Log::error('Admin\BlogController@getSessions failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch sessions'], 500);
        }
    }
 
    public function destroySession($id)
    {
        try {
            $session = ScrapingSession::where('type', 'blog')->findOrFail($id);
            $session->delete();
            return response()->json(['message' => 'Session deleted successfully']);
        } catch (\Exception $e) {
            Log::error('Admin\BlogController@destroySession failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete session'], 500);
        }
    }

    public function aiRewrite(Request $request, AiService $ai)
    {
        try {
            $request->validate([
                'content' => 'required|string',
                'prompt' => 'nullable|string',
            ]);

            Log::info('AI Rewrite Input Length: ' . strlen($request->input('content')));
            
            $rewritten = $ai->rewriteContent($request->input('content'), $request->input('prompt'));

            if (!$rewritten) {
                Log::error('AI Rewrite returned null/empty');
                return response()->json(['error' => 'AI rewriting failed'], 500);
            }

            Log::info('AI Rewrite Output Length: ' . strlen($rewritten));

            // If the AI returned markdown, convert it to HTML for the rich editor
            $converter = new \League\CommonMark\GithubFlavoredMarkdownConverter([
                'html_input' => 'strip',
                'allow_unsafe_links' => false,
            ]);
            $htmlContent = $converter->convert($rewritten)->getContent();

            Log::info('HTML Conversion Output Length: ' . strlen($htmlContent));

            return response()->json(['content' => $htmlContent]);
        } catch (\Exception $e) {
            Log::error('Admin\BlogController@aiRewrite failed: ' . $e->getMessage());
            return response()->json(['error' => 'AI service unavailable'], 500);
        }
    }
}
