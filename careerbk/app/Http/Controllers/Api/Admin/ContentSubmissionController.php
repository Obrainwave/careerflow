<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContentSubmission;
use App\Models\BlogPost;
use App\Models\AuthorTopicSelection;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

class ContentSubmissionController extends Controller
{
    public function index(Request $request)
    {
        try {
            $query = ContentSubmission::with(['author.user', 'topic', 'category'])
                ->where('status', '!=', 'draft');

            if ($request->has('status') && $request->status) {
                $query->where('status', $request->status);
            }
            
            if ($request->has('author_id') && $request->author_id) {
                $query->where('author_id', $request->author_id);
            }

            if ($request->has('topic_id') && $request->topic_id) {
                $query->where('topic_id', $request->topic_id);
            }

            $submissions = $query->latest()->paginate($request->input('per_page', 20));

            return response()->json($submissions);
        } catch (\Exception $e) {
            Log::error('Admin/ContentSubmissionController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load submissions'], 500);
        }
    }

    public function show($id)
    {
        try {
            $submission = ContentSubmission::with(['author.user', 'topic', 'category'])
                ->where('status', '!=', 'draft')
                ->findOrFail($id);

            return response()->json($submission);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Submission not found'], 404);
        } catch (\Exception $e) {
            Log::error('Admin/ContentSubmissionController@show failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load submission'], 500);
        }
    }

    public function approve(Request $request, $id)
    {
        try {
            $submission = ContentSubmission::with(['author.wallet', 'topic', 'author.user'])->findOrFail($id);

            if ($submission->status !== 'pending') {
                return response()->json(['error' => 'Only pending submissions can be approved.'], 400);
            }

            DB::beginTransaction();

            // Create BlogPost
            $blogPost = BlogPost::create([
                'title' => $submission->title,
                'slug' => $submission->slug,
                'content' => $submission->content,
                'excerpt' => $submission->excerpt,
                'image' => $submission->image,
                'category_id' => $submission->category_id,
                'author_id' => $submission->author_id,
                'tags' => $submission->tags,
                'status' => 'published',
            ]);

            // Update submission
            $submission->update([
                'status' => 'approved',
                'blog_post_id' => $blogPost->id,
                'approved_at' => now(),
            ]);

            // Update topic selection status
            AuthorTopicSelection::where('author_id', $submission->author_id)
                ->where('topic_id', $submission->topic_id)
                ->update(['status' => 'completed']);

            // Credit wallet
            if ($submission->author->wallet && $submission->topic) {
                $amount = (float) $submission->topic->amount;
                $submission->author->wallet->credit(
                    $amount,
                    'content_approval',
                    "Content approval: {$submission->title}",
                    $submission->id
                );
            }

            DB::commit();

            // Dispatch Mail
            if ($submission->author->user) {
                Mail::to($submission->author->user->email)
                    ->queue(new \App\Mail\ContentApprovedMail($submission, $blogPost));
            }

            return response()->json(['message' => 'Submission approved successfully', 'blog_post' => $blogPost]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Submission not found'], 404);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Content submission approval failed: ' . $e->getMessage());
            return response()->json(['error' => 'Approval failed: ' . $e->getMessage()], 500);
        }
    }

    public function reject(Request $request, $id)
    {
        try {
            $validated = $request->validate([
                'rejection_note' => 'required|string',
                'can_resubmit' => 'required|boolean',
            ]);

            $submission = ContentSubmission::with('author.user')->findOrFail($id);

            if ($submission->status !== 'pending') {
                return response()->json(['error' => 'Only pending submissions can be rejected.'], 400);
            }

            $submission->update([
                'status' => 'rejected',
                'rejection_note' => $validated['rejection_note'],
                'can_resubmit' => $validated['can_resubmit'],
                'rejected_at' => now(),
            ]);

            if ($submission->author->user) {
                Mail::to($submission->author->user->email)
                    ->queue(new \App\Mail\ContentRejectedMail($submission));
            }

            return response()->json(['message' => 'Submission rejected successfully']);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['error' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Submission not found'], 404);
        } catch (\Exception $e) {
            Log::error('Admin/ContentSubmissionController@reject failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to reject submission'], 500);
        }
    }
}
