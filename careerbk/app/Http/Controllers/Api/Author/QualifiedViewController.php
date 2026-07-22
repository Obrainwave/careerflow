<?php

namespace App\Http\Controllers\Api\Author;

use App\Http\Controllers\Controller;
use App\Models\AuthorQualifiedView;
use App\Models\BlogPost;
use App\Models\ContentSubmission;
use App\Services\AuthorViewSecurityService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class QualifiedViewController extends Controller
{
    protected $securityService;

    public function __construct(AuthorViewSecurityService $securityService)
    {
        $this->securityService = $securityService;
    }

    public function __invoke(Request $request, $blogPostId)
    {
        try {
            $validated = $request->validate([
                'read_seconds' => 'required|integer|min:0',
                'scroll_depth' => 'required|numeric|min:0|max:100',
                'visitor_fingerprint' => 'required|string|max:255'
            ]);

            $blogPost = BlogPost::whereNotNull('author_id')->findOrFail($blogPostId);

            // Fetch the linked content submission to ensure it's tracked properly and exists
            $submission = ContentSubmission::where('blog_post_id', $blogPost->id)->first();
            if (!$submission) {
                return response()->json(['error' => 'This post does not support qualified views.'], 400);
            }

            // 1. Self-view check
            // Note: Sanctum allows checking if a user is authenticated on a public route using `auth('sanctum')->user()`
            $user = auth('sanctum')->user();
            if ($user && $this->securityService->isSelfView($blogPost->id, $user)) {
                return response()->json([
                    'qualified' => false,
                    'reason' => 'self_view'
                ], 200);
            }

            // 2. 24-hour window check
            if ($this->securityService->isWithin24HourWindow($validated['visitor_fingerprint'], $blogPost->id)) {
                return response()->json([
                    'qualified' => false,
                    'reason' => 'already_counted'
                ], 200);
            }

            $xForwardedFor = $request->header('X-Forwarded-For');
            $clientIp = $xForwardedFor
                ? trim(explode(',', $xForwardedFor)[0])
                : $request->ip();
            $ip = ($request->header('CF-Connecting-IP') ?: null) ?? $clientIp;
            $ip = $ip ?? '0.0.0.0';
            // 3. Manipulation check
            $flagReason = $this->securityService->checkManipulation($validated['visitor_fingerprint'], $ip, $blogPost->id);
            if ($flagReason) {
                AuthorQualifiedView::updateOrCreate(
                    [
                        'visitor_fingerprint' => $validated['visitor_fingerprint'],
                        'blog_post_id' => $blogPost->id,
                    ],
                    [
                        'author_id' => $blogPost->author_id,
                        'visitor_ip' => $ip,
                        'read_seconds' => $validated['read_seconds'],
                        'scroll_depth' => $validated['scroll_depth'],
                        'is_flagged' => true,
                        'flag_reason' => $flagReason,
                    ]
                );

                return response()->json([
                    'qualified' => false,
                    'reason' => 'flagged'
                ], 200);
            }

            // Qualification Check
            $requiredReadSeconds = max(1, $blogPost->reading_time * 60 * 0.5);
            $isQualified = ($validated['read_seconds'] >= $requiredReadSeconds) && ($validated['scroll_depth'] >= 50);

            $view = AuthorQualifiedView::updateOrCreate(
                [
                    'visitor_fingerprint' => $validated['visitor_fingerprint'],
                    'blog_post_id' => $blogPost->id,
                ],
                [
                    'author_id' => $blogPost->author_id,
                    'visitor_ip' => $ip,
                    'read_seconds' => $validated['read_seconds'],
                    'scroll_depth' => $validated['scroll_depth'],
                ]
            );

            if ($isQualified && !$view->is_qualified) {
                $view->update([
                    'is_qualified' => true,
                    'qualified_at' => now(),
                ]);
            }

            return response()->json([
                'qualified' => $view->is_qualified,
                'read_seconds' => $validated['read_seconds'],
                'scroll_depth' => $validated['scroll_depth']
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['error' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Blog post not found'], 404);
        } catch (\Exception $e) {
            Log::error('AuthorQualifiedViewController failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to process view event'], 500);
        }
    }
}
