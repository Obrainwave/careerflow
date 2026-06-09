<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AssessmentTestCase extends Model
{
    protected $fillable = [
        'question_id',
        'input',
        'expected_output',
        'is_hidden',
    ];

    protected $casts = [
        'is_hidden' => 'boolean',
    ];

    public function question()
    {
        return $this->belongsTo(AssessmentQuestion::class, 'question_id');
    }
}
