<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CandidateAttempt extends Model
{
    protected $fillable = [
        'user_id',
        'application_id',
        'assessment_id',
        'attempt_number',
        'status',
        'started_at',
        'submitted_at',
        'expires_at',
        'score',
        'passed',
        'grading_metadata',
        'proctoring_session_id',
    ];

    protected $casts = [
        'started_at' => 'datetime',
        'submitted_at' => 'datetime',
        'expires_at' => 'datetime',
        'passed' => 'boolean',
        'grading_metadata' => 'json',
        'score' => 'decimal:2',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function application()
    {
        return $this->belongsTo(JobApplication::class, 'application_id');
    }

    public function assessment()
    {
        return $this->belongsTo(Assessment::class);
    }

    public function answers()
    {
        return $this->hasMany(AttemptAnswer::class, 'attempt_id');
    }

    public function proctoringSession()
    {
        return $this->belongsTo(ProctoringSession::class, 'proctoring_session_id');
    }
}
