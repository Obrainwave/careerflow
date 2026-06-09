<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AttemptAnswer extends Model
{
    protected $fillable = [
        'attempt_id',
        'question_id',
        'answer',
        'code_output',
        'execution_time_ms',
        'memory_used_kb',
        'is_correct',
        'score',
    ];

    protected $casts = [
        'answer' => 'json',
        'is_correct' => 'boolean',
        'score' => 'decimal:2',
        'execution_time_ms' => 'integer',
        'memory_used_kb' => 'integer',
    ];

    public function attempt()
    {
        return $this->belongsTo(CandidateAttempt::class, 'attempt_id');
    }

    public function question()
    {
        return $this->belongsTo(AssessmentQuestion::class, 'question_id');
    }
}
