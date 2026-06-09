<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\AssessmentQuestion;
use App\Models\Company;
use App\Models\QuestionGroup;
use Illuminate\Http\Request;

class AssessmentQuestionController extends Controller
{
    public function index(Request $request)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        $request->validate(['group_id' => 'required|exists:question_groups,id']);
        
        // Ensure group belongs to company or is global
        $group = QuestionGroup::where(function($q) use ($company) {
            $q->whereNull('company_id')->orWhere('company_id', $company->id);
        })->findOrFail($request->group_id);

        $query = $group->questions()->with('testCases');

        // Employer cannot see inactive global questions
        if (is_null($group->company_id)) {
            $query->where('is_archived', false);
        }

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

        if ($request->filled('status')) {
            if ($request->status === 'active') {
                $query->where('is_archived', false);
            } elseif ($request->status === 'inactive') {
                $query->where('is_archived', true);
            }
        }

        $query->orderBy('created_at', 'desc');

        $perPage = $request->input('per_page', 10);
        $questions = $query->paginate($perPage);
            
        return response()->json($questions);
    }

    public function stats(Request $request)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        $request->validate(['group_id' => 'required|exists:question_groups,id']);
        
        $group = QuestionGroup::where(function($q) use ($company) {
            $q->whereNull('company_id')->orWhere('company_id', $company->id);
        })->findOrFail($request->group_id);

        $query = $group->questions();

        // Employer cannot see inactive global questions
        if (is_null($group->company_id)) {
            $query->where('is_archived', false);
        }

        $stats = $query->selectRaw('type, count(*) as count')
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
        $company = Company::where('user_id', $request->user()->id)->first();
        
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
            'test_cases' => 'nullable|array',
            'test_cases.*.input' => 'nullable|string',
            'test_cases.*.expected_output' => 'required_with:test_cases|string',
            'test_cases.*.is_hidden' => 'nullable|boolean',
        ]);

        // Employer can only add questions to their OWN groups
        $group = QuestionGroup::where('company_id', $company->id)->findOrFail($request->group_id);

        $question = AssessmentQuestion::create([
            'question_group_id' => $group->id,
            'company_id' => $company->id,
            'is_global' => false,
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

        if ($request->type === 'coding' && $request->has('test_cases')) {
            foreach ($request->test_cases as $tc) {
                $question->testCases()->create([
                    'input' => $tc['input'] ?? '',
                    'expected_output' => $tc['expected_output'],
                    'is_hidden' => $tc['is_hidden'] ?? false,
                ]);
            }
        }

        $question->load('testCases');

        // Explicitly increment the question bank usage
        $subscriptionService = app(\App\Services\SubscriptionService::class);
        $subscriptionService->incrementFeatureUsage($company, 'max_question_bank');

        return response()->json($question, 201);
    }

    public function show(Request $request, $id)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        
        $question = AssessmentQuestion::with('testCases')->where(function($q) use ($company) {
            $q->whereNull('company_id')->orWhere('company_id', $company->id);
        })->findOrFail($id);
        
        return response()->json($question);
    }

    public function update(Request $request, $id)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        
        // Employer can only update their OWN questions
        $question = AssessmentQuestion::where('company_id', $company->id)->findOrFail($id);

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
            'test_cases' => 'nullable|array',
            'test_cases.*.id' => 'nullable|integer|exists:assessment_test_cases,id',
            'test_cases.*.input' => 'nullable|string',
            'test_cases.*.expected_output' => 'required_with:test_cases|string',
            'test_cases.*.is_hidden' => 'nullable|boolean',
        ]);

        $question->update($request->except('test_cases'));

        if ($question->type === 'coding' && $request->has('test_cases')) {
            $keepIds = [];
            foreach ($request->test_cases as $tc) {
                if (isset($tc['id'])) {
                    $testCase = $question->testCases()->findOrFail($tc['id']);
                    $testCase->update([
                        'input' => $tc['input'] ?? '',
                        'expected_output' => $tc['expected_output'],
                        'is_hidden' => $tc['is_hidden'] ?? false,
                    ]);
                    $keepIds[] = $testCase->id;
                } else {
                    $newTestCase = $question->testCases()->create([
                        'input' => $tc['input'] ?? '',
                        'expected_output' => $tc['expected_output'],
                        'is_hidden' => $tc['is_hidden'] ?? false,
                    ]);
                    $keepIds[] = $newTestCase->id;
                }
            }
            // Delete any test cases not in the request
            $question->testCases()->whereNotIn('id', $keepIds)->delete();
        }

        $question->load('testCases');

        return response()->json($question);
    }

    public function destroy(Request $request, $id)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        
        $question = AssessmentQuestion::where('company_id', $company->id)->findOrFail($id);
        $question->delete();

        return response()->json(null, 204);
    }
}
