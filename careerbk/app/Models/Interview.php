<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Interview extends Model
{
    protected $fillable = [
        'application_id',
        'pipeline_stage_id',
        'type',
        'scheduled_at',
        'duration_minutes',
        'meeting_link',
        'physical_address',
        'notes',
        'status',
        'completed_at',
    ];

    protected $casts = [
        'scheduled_at' => 'datetime',
        'completed_at' => 'datetime',
        'duration_minutes' => 'integer',
    ];

    public function application()
    {
        return $this->belongsTo(JobApplication::class, 'application_id');
    }

    public function stage()
    {
        return $this->belongsTo(PipelineStage::class, 'pipeline_stage_id');
    }

    public function interviewers()
    {
        return $this->belongsToMany(User::class, 'interview_interviewers', 'interview_id', 'user_id');
    }
}
