<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProctoringSession extends Model
{
    protected $fillable = [
        'attempt_id',
        'mode',
        'storage_disk',
    ];

    public function attempt()
    {
        return $this->belongsTo(CandidateAttempt::class, 'attempt_id');
    }

    public function events()
    {
        return $this->hasMany(ProctoringEvent::class, 'session_id');
    }
}
