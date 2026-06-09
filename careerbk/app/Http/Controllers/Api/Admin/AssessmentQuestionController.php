<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AssessmentQuestion;
use App\Models\QuestionGroup;
use Illuminate\Http\Request;

class AssessmentQuestionController extends Controller
{
    public function index(Request $request)
    {
        $request->validate(['group_id' => 'required|exists:question_groups,id']);
        
        $group = QuestionGroup::whereNull('company_id')->findOrFail($request->group_id);

        $query = $group->questions();

        if ($request->filled('search')) {
            $query->where('prompt', 'ilike', '%' . $request->search . '%');
        }

        if ($request->filled('type')) {
            $typeMap = [
                'mcq' => 'multiple_choice',
                'multiselect' => 'multiple_select',
                'coding' => 'coding_challenge',
            ];
            $dbType = $typeMap[$request->type] ?? $request->type;
            $query->where('type', $dbType);
        }

        if ($request->filled('difficulty')) {
            $query->where('difficulty', $request->difficulty);
        }

        $query->orderBy('created_at', 'desc');

        $perPage = $request->input('per_page', 10);
        $questions = $query->paginate($perPage);
            
        return response()->json($questions);
    }

    public function stats(Request $request)
    {
        $request->validate(['group_id' => 'required|exists:question_groups,id']);
        
        $group = QuestionGroup::whereNull('company_id')->findOrFail($request->group_id);

        $stats = $group->questions()
            ->selectRaw('type, count(*) as count')
            ->groupBy('type')
            ->pluck('count', 'type');

        $mappedStats = [
            'mcq' => $stats['multiple_choice'] ?? 0,
            'multiselect' => $stats['multiple_select'] ?? 0,
            'true_false' => $stats['true_false'] ?? 0,
            'essay' => $stats['essay'] ?? 0,
            'coding' => $stats['coding_challenge'] ?? 0,
        ];

        return response()->json($mappedStats);
    }

    public function store(Request $request)
    {
        $request->validate([
            'group_id' => 'required|exists:question_groups,id',
            'type' => 'required|in:mcq,multiselect,true_false,essay,coding',
            'prompt' => 'required|string',
            'options' => 'nullable|array',
            'correct_answer' => 'nullable',
            'explanation' => 'nullable|string',
            'score' => 'required|integer|min:1',
            'difficulty' => 'nullable|in:easy,medium,hard',
            'language' => 'nullable|string',
            'starter_code' => 'nullable|string',
        ]);

        $group = QuestionGroup::whereNull('company_id')->findOrFail($request->group_id);

        $question = AssessmentQuestion::create([
            'question_group_id' => $group->id,
            'company_id' => null,
            'is_global' => true,
            'type' => $request->type,
            'prompt' => $request->prompt,
            'options' => $request->options,
            'correct_answer' => $request->correct_answer,
            'explanation' => $request->explanation,
            'score' => $request->score,
            'difficulty' => $request->difficulty,
            'language' => $request->language,
            'starter_code' => $request->starter_code,
            'is_archived' => false,
        ]);

        return response()->json($question, 201);
    }

    public function show($id)
    {
        $question = AssessmentQuestion::whereNull('company_id')->findOrFail($id);
        return response()->json($question);
    }

    public function update(Request $request, $id)
    {
        $question = AssessmentQuestion::whereNull('company_id')->findOrFail($id);

        $request->validate([
            'type' => 'sometimes|in:mcq,multiselect,true_false,essay,coding',
            'prompt' => 'sometimes|string',
            'options' => 'nullable|array',
            'correct_answer' => 'nullable',
            'explanation' => 'nullable|string',
            'score' => 'sometimes|integer|min:1',
            'difficulty' => 'nullable|in:easy,medium,hard',
            'language' => 'nullable|string',
            'starter_code' => 'nullable|string',
            'is_archived' => 'sometimes|boolean',
        ]);

        $question->update($request->all());

        return response()->json($question);
    }

    public function destroy($id)
    {
        $question = AssessmentQuestion::whereNull('company_id')->findOrFail($id);
        $question->delete();

        return response()->json(null, 204);
    }
}
