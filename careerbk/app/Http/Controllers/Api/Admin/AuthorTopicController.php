<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuthorTopic;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class AuthorTopicController extends Controller
{
    public function index(Request $request)
    {
        try {
            $topics = AuthorTopic::with('category')
                ->withCount('selections', 'submissions')
                ->latest()
                ->paginate($request->input('per_page', 20));

            return response()->json($topics);
        } catch (\Exception $e) {
            Log::error('Admin/AuthorTopicController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load topics'], 500);
        }
    }

    public function store(Request $request)
    {
        try {
            $request->merge([
                'topic' => $request->input('topic', $request->input('title')),
                'amount' => $request->input('amount', $request->input('approval_amount')),
                'author_limit' => $request->input('author_limit', $request->input('total_slots')),
                'accepted_plagiarism_percentage' => $request->input('accepted_plagiarism_percentage', $request->input('max_plagiarism_percent')),
            ]);

            $validated = $request->validate([
                'category_id' => 'required|exists:categories,id',
                'topic' => 'required|string|max:255',
                'description' => 'required|string',
                'amount' => 'required|numeric|min:0',
                'author_limit' => 'required|integer|min:1',
                'min_words' => 'required|integer|min:100',
                'accepted_plagiarism_percentage' => 'required|numeric|min:0|max:100',
                'views_amount_per_100' => 'required|numeric|min:0',
                'is_active' => 'boolean'
            ]);

            $topic = AuthorTopic::create($validated);

            return response()->json([
                'message' => 'Topic created successfully',
                'data' => $topic
            ], 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Admin/AuthorTopicController@store failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create topic'], 500);
        }
    }

    public function show(AuthorTopic $authorTopic)
    {
        try {
            $authorTopic->load('category');
            return response()->json($authorTopic);
        } catch (\Exception $e) {
            Log::error('Admin/AuthorTopicController@show failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load topic'], 500);
        }
    }

    public function update(Request $request, AuthorTopic $authorTopic)
    {
        try {
            $request->merge([
                'topic' => $request->input('topic', $request->input('title')),
                'amount' => $request->input('amount', $request->input('approval_amount')),
                'author_limit' => $request->input('author_limit', $request->input('total_slots')),
                'accepted_plagiarism_percentage' => $request->input('accepted_plagiarism_percentage', $request->input('max_plagiarism_percent')),
            ]);

            $validated = $request->validate([
                'category_id' => 'required|exists:categories,id',
                'topic' => 'required|string|max:255',
                'description' => 'required|string',
                'amount' => 'required|numeric|min:0',
                'author_limit' => 'required|integer|min:1',
                'min_words' => 'required|integer|min:100',
                'accepted_plagiarism_percentage' => 'required|numeric|min:0|max:100',
                'views_amount_per_100' => 'required|numeric|min:0',
                'is_active' => 'boolean'
            ]);

            $authorTopic->update($validated);

            return response()->json([
                'message' => 'Topic updated successfully',
                'data' => $authorTopic
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Admin/AuthorTopicController@update failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to update topic'], 500);
        }
    }

    public function destroy(AuthorTopic $authorTopic)
    {
        try {
            $authorTopic->delete();

            return response()->json([
                'message' => 'Topic deleted successfully'
            ]);
        } catch (\Exception $e) {
            Log::error('Admin/AuthorTopicController@destroy failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete topic'], 500);
        }
    }
}
