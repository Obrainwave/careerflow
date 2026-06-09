<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RecruitmentPipeline extends Model
{
    protected $fillable = [
        'company_id',
        'name',
        'is_template',
        'is_locked',
    ];

    protected $casts = [
        'is_template' => 'boolean',
        'is_locked' => 'boolean',
    ];

    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    public function stages()
    {
        return $this->hasMany(PipelineStage::class, 'pipeline_id')->orderBy('order');
    }

    public function jobs()
    {
        return $this->hasMany(JobPosting::class, 'pipeline_id');
    }
}
