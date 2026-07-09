<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Assessment extends Model
{
    protected $fillable = [
        'company_id',
        'pipeline_stage_id',
        'title',
        'type',
        'description',
        'instructions',
        'time_limit_minutes',
        'max_attempts',
        'allow_calculator',
        'allow_dictionary',
        'show_result_summary',
        'show_detailed_results',
        'is_preparation',
        'question_count',
        'pass_score',
        'proctoring_mode',
        'tab_monitoring',
        'is_active',
    ];

    protected $casts = [
        'time_limit_minutes' => 'integer',
        'max_attempts' => 'integer',
        'allow_calculator' => 'boolean',
        'allow_dictionary' => 'boolean',
        'show_result_summary' => 'boolean',
        'show_detailed_results' => 'boolean',
        'is_preparation' => 'boolean',
        'question_count' => 'integer',
        'pass_score'           => 'integer',
        'is_active'            => 'boolean',
        'tab_monitoring'       => 'boolean',
    ];

    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    public function stage()
    {
        return $this->belongsTo(PipelineStage::class, 'pipeline_stage_id');
    }

    public function questions()
    {
        return $this->belongsToMany(AssessmentQuestion::class, 'assessment_selected_questions', 'assessment_id', 'question_id');
    }

    public function attempts()
    {
        return $this->hasMany(CandidateAttempt::class);
    }
}
