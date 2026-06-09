<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\RecruitmentPipeline;
use App\Models\PipelineStage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PipelineController extends Controller
{
    public function index(Request $request)
    {
        $pipelines = RecruitmentPipeline::with('stages')
            ->whereNull('company_id')
            ->where('is_template', true)
            ->get();

        return response()->json($pipelines);
    }

    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:150',
            'is_template' => 'boolean'
        ]);

        $pipeline = RecruitmentPipeline::create([
            'company_id' => null,
            'name' => $request->name,
            'is_template' => $request->is_template ?? true,
        ]);

        return response()->json($pipeline, 201);
    }

    public function show(Request $request, $id)
    {
        $pipeline = RecruitmentPipeline::with('stages')
            ->whereNull('company_id')
            ->findOrFail($id);
            
        return response()->json($pipeline);
    }

    public function update(Request $request, $id)
    {
        $pipeline = RecruitmentPipeline::whereNull('company_id')->findOrFail($id);

        $request->validate(['name' => 'required|string|max:150']);

        $pipeline->update(['name' => $request->name]);

        return response()->json($pipeline);
    }

    public function destroy(Request $request, $id)
    {
        $pipeline = RecruitmentPipeline::whereNull('company_id')->findOrFail($id);
        
        $pipeline->delete();

        return response()->json(null, 204);
    }

    public function storeStage(Request $request, $id)
    {
        $pipeline = RecruitmentPipeline::whereNull('company_id')->findOrFail($id);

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
        $pipeline = RecruitmentPipeline::whereNull('company_id')->findOrFail($id);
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
        $pipeline = RecruitmentPipeline::whereNull('company_id')->findOrFail($id);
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
        $pipeline = RecruitmentPipeline::whereNull('company_id')->findOrFail($id);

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
}
