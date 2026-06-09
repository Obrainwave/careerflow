<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PipelineStage extends Model
{
    protected $fillable = [
        'pipeline_id',
        'name',
        'type',
        'order',
        'progression_mode',
        'min_score',
        'is_required',
    ];

    protected $casts = [
        'is_required' => 'boolean',
        'order' => 'integer',
        'min_score' => 'integer',
    ];

    public function pipeline()
    {
        return $this->belongsTo(RecruitmentPipeline::class, 'pipeline_id');
    }

    public function assessment()
    {
        return $this->hasOne(Assessment::class, 'pipeline_stage_id');
    }
}
