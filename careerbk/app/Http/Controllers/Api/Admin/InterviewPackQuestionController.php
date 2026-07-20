<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\InterviewPack;
use App\Models\InterviewPackQuestion;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;

class InterviewPackQuestionController extends Controller
{
    /**
     * GET /api/admin/interview-packs/{packId}/questions
     */
    public function index($packId)
    {
        try {
            $pack = InterviewPack::findOrFail($packId);
            $questions = $pack->questions;
            return response()->json($questions);
        } catch (\Exception $e) {
            Log::error('Admin\InterviewPackQuestionController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch questions'], 500);
        }
    }

    /**
     * POST /api/admin/interview-packs/{packId}/questions
     */
    public function store(Request $request, $packId)
    {
        try {
            $pack = InterviewPack::findOrFail($packId);

            $validated = $request->validate([
                'question' => 'required|string',
                'expected_response' => 'required|string',
                'explanation' => 'nullable|string',
                'sort_order' => 'integer',
                'is_active' => 'boolean',
            ]);

            $question = $pack->questions()->create($validated);

            $this->flushPackCache($pack);

            return response()->json($question, 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['error' => $e->errors()], 422);
        } catch (\Exception $e) {
            Log::error('Admin\InterviewPackQuestionController@store failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create question'], 500);
        }
    }

    /**
     * PUT /api/admin/interview-packs/{packId}/questions/{id}
     */
    public function update(Request $request, $packId, $id)
    {
        try {
            $pack = InterviewPack::findOrFail($packId);
            $question = $pack->questions()->findOrFail($id);

            $validated = $request->validate([
                'question' => 'sometimes|required|string',
                'expected_response' => 'sometimes|required|string',
                'explanation' => 'nullable|string',
                'sort_order' => 'integer',
                'is_active' => 'boolean',
            ]);

            $question->update($validated);

            $this->flushPackCache($pack);

            return response()->json($question);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['error' => $e->errors()], 422);
        } catch (\Exception $e) {
            Log::error('Admin\InterviewPackQuestionController@update failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to update question'], 500);
        }
    }

    /**
     * DELETE /api/admin/interview-packs/{packId}/questions/{id}
     */
    public function destroy($packId, $id)
    {
        try {
            $pack = InterviewPack::findOrFail($packId);
            $question = $pack->questions()->findOrFail($id);
            $question->delete();

            $this->flushPackCache($pack);

            return response()->json(['message' => 'Question deleted successfully']);
        } catch (\Exception $e) {
            Log::error('Admin\InterviewPackQuestionController@destroy failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete question'], 500);
        }
    }

    private function flushPackCache(InterviewPack $pack)
    {
        Cache::tags(['interview-packs'])->flush();
    }

    /**
     * POST /api/admin/interview-packs/{packId}/questions/generate-ai
     */
    public function generateAi(Request $request, $packId, \App\Services\AiService $aiService)
    {
        try {
            $pack = InterviewPack::findOrFail($packId);

            $validated = $request->validate([
                'count' => 'required|integer|min:1|max:20',
                'custom_prompt' => 'nullable|string',
            ]);

            $count = $validated['count'];
            $customPrompt = $validated['custom_prompt'] ?? '';

            $questions = $aiService->generateQuestionsForPack($pack, $count, $customPrompt);

            if (empty($questions)) {
                return response()->json(['error' => 'Failed to generate questions. AI provider may be down.'], 500);
            }

            $maxSortOrder = $pack->questions()->max('sort_order') ?? 0;
            $createdQuestions = [];

            foreach ($questions as $qData) {
                $maxSortOrder++;
                $createdQuestions[] = $pack->questions()->create([
                    'question' => $qData['question'],
                    'expected_response' => $qData['expected_response'],
                    'explanation' => $qData['explanation'] ?? '',
                    'sort_order' => $maxSortOrder,
                    'is_active' => true,
                ]);
            }

            $this->flushPackCache($pack);

            return response()->json([
                'message' => count($createdQuestions) . ' questions generated successfully',
                'questions' => $createdQuestions
            ], 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['error' => $e->errors()], 422);
        } catch (\Exception $e) {
            Log::error('Admin\InterviewPackQuestionController@generateAi failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to generate questions'], 500);
        }
    }
}
