<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\RecruitmentPipeline;
use App\Models\PipelineStage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PipelineController extends Controller
{
    public function index(Request $request)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        if (!$company) return response()->json(['error' => 'No company found'], 403);

        $pipelines = RecruitmentPipeline::with('stages')
            ->where('is_template', true)
            ->where(function($q) use ($company) {
                $q->where('company_id', $company->id)->orWhereNull('company_id');
            })
            ->get();

        return response()->json($pipelines);
    }

    public function store(Request $request)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        
        $request->validate([
            'name' => 'required|string|max:150',
            'is_template' => 'boolean'
        ]);

        $pipeline = RecruitmentPipeline::create([
            'company_id' => $company->id,
            'name' => $request->name,
            'is_template' => $request->is_template ?? false,
        ]);

        return response()->json($pipeline, 201);
    }

    public function show(Request $request, $id)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        
        $pipeline = RecruitmentPipeline::with(['stages', 'jobs'])
            ->where(function($q) use ($company) {
                $q->where('company_id', $company->id)->orWhereNull('company_id');
            })->findOrFail($id);
            
        return response()->json($pipeline);
    }

    public function update(Request $request, $id)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        $pipeline = RecruitmentPipeline::where('company_id', $company->id)->findOrFail($id);

        $request->validate(['name' => 'required|string|max:150']);

        $pipeline->update(['name' => $request->name]);

        return response()->json($pipeline);
    }

    public function destroy(Request $request, $id)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        $pipeline = RecruitmentPipeline::where('company_id', $company->id)->findOrFail($id);
        
        // Lock check removed

        $pipeline->delete();

        return response()->json(null, 204);
    }

    public function storeStage(Request $request, $id)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        $pipeline = RecruitmentPipeline::where('company_id', $company->id)->findOrFail($id);
        
        // Lock check removed

        $request->validate([
            'name' => 'required|string|max:150',
            'type' => 'required|string',
            'progression_mode' => 'in:manual,automatic,hybrid',
            'min_score' => 'nullable|integer',
            'is_required' => 'boolean'
        ]);

        $maxOrder = $pipeline->stages()->max('order') ?? 0;

        $stage = $pipeline->stages()->create([
            'name' => $request->name,
            'type' => $request->type,
            'order' => $maxOrder + 1,
            'progression_mode' => $request->progression_mode ?? 'manual',
            'min_score' => $request->min_score,
            'is_required' => $request->is_required ?? true,
        ]);

        return response()->json($stage, 201);
    }

    public function updateStage(Request $request, $id, $stageId)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        $pipeline = RecruitmentPipeline::where('company_id', $company->id)->findOrFail($id);
        
        // Lock check removed

        $stage = $pipeline->stages()->findOrFail($stageId);

        $request->validate([
            'name' => 'sometimes|string|max:150',
            'type' => 'sometimes|string',
            'progression_mode' => 'sometimes|in:manual,automatic,hybrid',
            'min_score' => 'nullable|integer',
            'is_required' => 'sometimes|boolean'
        ]);

        $stage->update($request->only(['name', 'type', 'progression_mode', 'min_score', 'is_required']));

        return response()->json($stage);
    }

    public function destroyStage(Request $request, $id, $stageId)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        $pipeline = RecruitmentPipeline::where('company_id', $company->id)->findOrFail($id);
        
        // Lock check removed

        $stage = $pipeline->stages()->findOrFail($stageId);
        $stage->delete();

        // Reorder remaining stages
        $stages = $pipeline->stages()->orderBy('order')->get();
        foreach ($stages as $index => $st) {
            $st->update(['order' => $index + 1]);
        }

        return response()->json(null, 204);
    }

    public function reorderStages(Request $request, $id)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        $pipeline = RecruitmentPipeline::where('company_id', $company->id)->findOrFail($id);
        
        // Lock check removed

        $request->validate([
            'stages' => 'required|array',
            'stages.*.id' => 'required|exists:pipeline_stages,id',
            'stages.*.order' => 'required|integer'
        ]);

        DB::transaction(function () use ($request, $pipeline) {
            foreach ($request->stages as $stageData) {
                $pipeline->stages()->where('id', $stageData['id'])->update(['order' => $stageData['order']]);
            }
        });

        return response()->json($pipeline->stages()->orderBy('order')->get());
    }

    public function duplicate(Request $request, $id)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        $pipeline = RecruitmentPipeline::where(function($q) use ($company) {
            $q->where('company_id', $company->id)->orWhereNull('company_id');
        })->findOrFail($id);

        $newPipeline = $pipeline->replicate();
        $newPipeline->name = $pipeline->name . ' (Copy)';
        $newPipeline->company_id = $company->id;
        $newPipeline->is_template = true; // Make it a template for their company
        $newPipeline->is_locked = false;
        $newPipeline->save();

        foreach ($pipeline->stages as $stage) {
            $newStage = $stage->replicate();
            $newStage->pipeline_id = $newPipeline->id;
            $newStage->save();
        }

        return response()->json($newPipeline->load('stages'), 201);
    }
}
