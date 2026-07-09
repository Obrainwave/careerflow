<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Assessment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AssessmentController extends Controller
{
    public function index(Request $request)
    {
        $query = Assessment::with('questions')
            ->withCount('attempts')
            ->where('is_preparation', true);

        if ($request->filled('search')) {
            $query->where('title', 'ilike', '%' . $request->search . '%');
        }

        return response()->json($query->orderBy('created_at', 'desc')->get());
    }

    public function show(Request $request, $id)
    {
        $assessment = Assessment::with('questions')
            ->where('is_preparation', true)
            ->findOrFail($id);

        return response()->json($assessment);
    }

    public function store(Request $request)
    {
        $request->validate([
            'title' => 'required|string|max:150',
            'description' => 'nullable|string',
            'instructions' => 'nullable|string',
            'time_limit_minutes' => 'nullable|integer',
            'max_attempts' => 'nullable|integer',
            'pass_score' => 'nullable|integer',
            'question_count' => 'nullable|integer',
            'show_detailed_results' => 'nullable|boolean',
            'question_ids' => 'required|array',
            'question_ids.*' => 'exists:assessment_questions,id',
            'is_active' => 'nullable|boolean',
        ]);

        DB::beginTransaction();
        try {
            $assessment = Assessment::create([
                'company_id' => null,
                'pipeline_stage_id' => null,
                'title' => $request->title,
                'type' => 'quiz',
                'description' => $request->description,
                'instructions' => $request->instructions,
                'time_limit_minutes' => $request->time_limit_minutes,
                'max_attempts' => $request->max_attempts ?? 0, // 0 means unlimited
                'pass_score' => $request->pass_score ?? 50,
                'show_result_summary' => true,
                'show_detailed_results' => $request->show_detailed_results ?? false,
                'question_count' => $request->question_count ?: count($request->question_ids),
                'is_preparation' => true,
                'is_active' => $request->is_active ?? true,
            ]);

            $assessment->questions()->sync($request->question_ids);

            DB::commit();

            return response()->json($assessment->load('questions'), 201);
        } catch (\Exception $e) {
            DB::rollBack();
            \Log::error('Failed to create admin prep assessment', ['error' => $e->getMessage()]);
            return response()->json(['error' => 'Failed to create assessment: ' . $e->getMessage()], 500);
        }
    }

    public function update(Request $request, $id)
    {
        $assessment = Assessment::where('is_preparation', true)->findOrFail($id);

        $request->validate([
            'title' => 'sometimes|string|max:150',
            'description' => 'nullable|string',
            'instructions' => 'nullable|string',
            'time_limit_minutes' => 'nullable|integer',
            'max_attempts' => 'nullable|integer',
            'pass_score' => 'nullable|integer',
            'question_count' => 'nullable|integer',
            'show_detailed_results' => 'nullable|boolean',
            'question_ids' => 'nullable|array',
            'question_ids.*' => 'exists:assessment_questions,id',
            'is_active' => 'nullable|boolean',
        ]);

        DB::beginTransaction();
        try {
            $assessment->update($request->only([
                'title', 'description', 'instructions', 'time_limit_minutes',
                'max_attempts', 'pass_score', 'question_count', 'show_detailed_results', 'is_active'
            ]));

            if ($request->has('question_ids')) {
                $assessment->questions()->sync($request->question_ids);
                if (!$request->has('question_count') || !$request->question_count) {
                    $assessment->update(['question_count' => count($request->question_ids)]);
                }
            }

            DB::commit();

            return response()->json($assessment->load('questions'));
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => 'Failed to update assessment'], 500);
        }
    }

    public function destroy($id)
    {
        $assessment = Assessment::where('is_preparation', true)->findOrFail($id);
        $assessment->questions()->detach();
        $assessment->delete();

        return response()->json(null, 204);
    }

    public function attempts(Request $request, $id)
    {
        $assessment = Assessment::where('is_preparation', true)->findOrFail($id);

        $attempts = \App\Models\CandidateAttempt::with('user:id,name,email,avatar')
            ->where('assessment_id', $id)
            ->orderBy('created_at', 'desc')
            ->paginate($request->get('per_page', 20));

        return response()->json($attempts);
    }
}
