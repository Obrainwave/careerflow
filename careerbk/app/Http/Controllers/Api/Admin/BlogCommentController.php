<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\BlogComment;
use App\Mail\CommentApprovedGuest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class BlogCommentController extends Controller
{
    /**
     * GET /api/admin/blog-comments
     * Query params:
     * - post_id
     * - status (pending|approved|all)
     */
    public function index(Request $request)
    {
        try {
            $query = BlogComment::with(['post', 'user']);

            if ($request->has('post_id')) {
                $query->where('blog_post_id', $request->post_id);
            }

            if ($request->has('status')) {
                $status = $request->status;
                if ($status === 'pending') {
                    $query->where('is_approved', false);
                } elseif ($status === 'approved') {
                    $query->where('is_approved', true);
                }
            }

            $comments = $query->orderBy('created_at', 'desc')->paginate(20);

            return response()->json($comments);
        } catch (\Exception $e) {
            Log::error('Admin BlogCommentController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch comments'], 500);
        }
    }

    /**
     * POST /api/admin/blog-comments/{id}/approve
     */
    public function approve(string $id)
    {
        try {
            $comment = BlogComment::findOrFail($id);
            $comment->is_approved = true;
            $comment->save();

            // Send notification to guest if they provided an email
            if (!$comment->user_id && $comment->email) {
                try {
                    Mail::to($comment->email)->send(new CommentApprovedGuest($comment));
                } catch (\Exception $e) {
                    Log::error('Failed to send CommentApprovedGuest email: ' . $e->getMessage());
                }
            }

            return response()->json([
                'success' => true,
                'message' => 'Comment approved successfully.',
                'comment' => $comment
            ]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Comment not found'], 404);
        } catch (\Exception $e) {
            Log::error('Admin BlogCommentController@approve failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to approve comment'], 500);
        }
    }

    /**
     * DELETE /api/admin/blog-comments/{id}
     */
    public function destroy(string $id)
    {
        try {
            $comment = BlogComment::findOrFail($id);
            $comment->delete();

            return response()->json([
                'success' => true,
                'message' => 'Comment deleted successfully.'
            ]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Comment not found'], 404);
        } catch (\Exception $e) {
            Log::error('Admin BlogCommentController@destroy failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete comment'], 500);
        }
    }
}
