<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AssessmentErrorReport extends Model
{
    protected $fillable = [
        'user_id',
        'assessment_id',
        'question_id',
        'message',
        'status',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function assessment()
    {
        return $this->belongsTo(Assessment::class);
    }

    public function question()
    {
        return $this->belongsTo(AssessmentQuestion::class, 'question_id');
    }
}
