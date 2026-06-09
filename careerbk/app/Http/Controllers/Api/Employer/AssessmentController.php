<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\Assessment;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AssessmentController extends Controller
{
    public function index(Request $request)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        if (!$company) return response()->json(['error' => 'No company found'], 403);

        $query = Assessment::with(['stage'])->where('company_id', $company->id);

        if ($request->has('pipeline_stage_id')) {
            $query->where('pipeline_stage_id', $request->pipeline_stage_id);
        }

        return response()->json($query->get());
    }

    public function show(Request $request, $id)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        
        $assessment = Assessment::with(['questions', 'stage'])
            ->where('company_id', $company->id)
            ->findOrFail($id);
            
        return response()->json($assessment);
    }

    public function store(Request $request)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        if (!$company) return response()->json(['error' => 'No company found'], 403);

        $request->validate([
            'pipeline_stage_id' => 'required|exists:pipeline_stages,id',
            'title' => 'required|string|max:150',
            'type' => 'required|string|in:quiz,coding,assignment',
            'description' => 'nullable|string',
            'instructions' => 'nullable|string',
            'time_limit_minutes' => 'nullable|integer',
            'allow_calculator' => 'nullable|boolean',
            'allow_dictionary' => 'nullable|boolean',
            'pass_score' => 'nullable|integer',
            'show_result_summary' => 'nullable|boolean',
            'question_count' => 'nullable|integer',
            'question_ids' => 'required|array',
            'question_ids.*' => 'exists:assessment_questions,id',
            'tab_monitoring' => 'nullable|boolean',
            'proctoring_mode' => 'nullable|string|in:disabled,snapshot,video',
        ]);

        DB::beginTransaction();
        try {
            $assessment = Assessment::create([
                'company_id' => $company->id,
                'pipeline_stage_id' => $request->pipeline_stage_id,
                'title' => $request->title,
                'type' => $request->type,
                'description' => $request->description,
                'instructions' => $request->instructions,
                'time_limit_minutes' => $request->time_limit_minutes,
                'max_attempts' => $request->max_attempts ?? 1,
                'allow_calculator' => $request->allow_calculator ?? false,
                'allow_dictionary' => $request->allow_dictionary ?? false,
                'question_count' => $request->question_count ?? count($request->question_ids),
                'pass_score' => $request->pass_score,
                'show_result_summary' => $request->show_result_summary ?? false,
                'tab_monitoring' => $request->tab_monitoring ?? false,
                'proctoring_mode' => $request->proctoring_mode ?? 'disabled',
                'is_active' => true,
            ]);

            $assessment->questions()->sync($request->question_ids);

            DB::commit();

            return response()->json($assessment->load('questions'), 201);
        } catch (\Exception $e) {
            DB::rollBack();
            \Log::error('Failed to create assessment', ['error' => $e->getMessage()]);
            return response()->json(['error' => 'Failed to create assessment'], 500);
        }
    }

    public function update(Request $request, $id)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        
        $assessment = Assessment::where('company_id', $company->id)->findOrFail($id);

        $request->validate([
            'title' => 'sometimes|string|max:150',
            'type' => 'sometimes|string|in:quiz,coding,assignment',
            'description' => 'nullable|string',
            'instructions' => 'nullable|string',
            'time_limit_minutes' => 'nullable|integer',
            'max_attempts' => 'nullable|integer',
            'allow_calculator' => 'nullable|boolean',
            'allow_dictionary' => 'nullable|boolean',
            'pass_score' => 'nullable|integer',
            'show_result_summary' => 'nullable|boolean',
            'question_count' => 'nullable|integer',
            'question_ids' => 'nullable|array',
            'question_ids.*' => 'exists:assessment_questions,id',
            'tab_monitoring' => 'nullable|boolean',
            'proctoring_mode' => 'nullable|string|in:disabled,snapshot,video',
        ]);

        DB::beginTransaction();
        try {
            $assessment->update($request->only([
                'title', 'type', 'description', 'instructions',
                'time_limit_minutes', 'max_attempts', 'allow_calculator', 'allow_dictionary', 'question_count', 'pass_score', 'show_result_summary', 'tab_monitoring', 'proctoring_mode'
            ]));

            if ($request->has('question_ids')) {
                $assessment->questions()->sync($request->question_ids);
                if (!$request->has('question_count')) {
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

    public function destroy(Request $request, $id)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        
        $assessment = Assessment::where('company_id', $company->id)->findOrFail($id);
        
        $assessment->questions()->detach();
        $assessment->delete();

        return response()->json(null, 204);
    }
}
