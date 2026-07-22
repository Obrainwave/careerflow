<?php

namespace App\Http\Controllers\Api\Author;

use App\Http\Controllers\Controller;
use App\Models\AuthorTopic;
use App\Models\AuthorTopicSelection;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class TopicController extends Controller
{
    public function index(Request $request)
    {
        try {
            $author = $request->user()->author;

            // Fetch topic IDs that this author has already submitted (pending or approved)
            $submittedTopicIds = \App\Models\ContentSubmission::where('author_id', $author->id)
                ->whereIn('status', ['pending', 'approved'])
                ->pluck('topic_id')
                ->flip();

            // Fetch active selections excluding submitted ones
            $selectedTopicIds = AuthorTopicSelection::where('author_id', $author->id)
                ->where('status', 'active')
                ->pluck('topic_id')
                ->reject(fn($id) => isset($submittedTopicIds[$id]))
                ->flip();

            $topics = AuthorTopic::active()->with('category')->get();

            $topics->transform(function ($topic) use ($selectedTopicIds) {
                $topic->available_slots = $topic->availableSlots();
                $topic->slots_remaining = $topic->available_slots;
                $topic->is_selected = isset($selectedTopicIds[$topic->id]);
                return $topic;
            });

            return response()->json($topics);
        } catch (\Exception $e) {
            Log::error('Author/TopicController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load topics'], 500);
        }
    }

    public function select(Request $request, $id)
    {
        try {
            $author = $request->user()->author;

            return DB::transaction(function () use ($author, $id) {
                // Lock the topic row for update to prevent concurrent over-selection.
                // Any concurrent request selecting the same topic will block here
                // until this transaction commits or rolls back.
                $topic = AuthorTopic::active()
                    ->lockForUpdate()
                    ->findOrFail($id);

                // Re-check slots inside the lock — the source of truth
                if (!$topic->hasAvailableSlot()) {
                    return response()->json(['error' => 'No slots available for this topic'], 422);
                }

                // Check if already selected
                $exists = AuthorTopicSelection::where('author_id', $author->id)
                    ->where('topic_id', $topic->id)
                    ->exists();

                if ($exists) {
                    return response()->json(['error' => 'You have already selected this topic'], 422);
                }

                AuthorTopicSelection::create([
                    'author_id'   => $author->id,
                    'topic_id'    => $topic->id,
                    'status'      => 'active',
                    'selected_at' => now(),
                ]);

                return response()->json(['message' => 'Topic selected successfully']);
            });
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Topic not found or inactive'], 404);
        } catch (\Exception $e) {
            Log::error('Author/TopicController@select failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to select topic'], 500);
        }
    }
}
