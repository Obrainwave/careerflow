<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AssessmentQuestion extends Model
{
    protected $fillable = [
        'question_group_id',
        'company_id',
        'is_global',
        'type',
        'prompt',
        'options',
        'correct_answer',
        'explanation',
        'score',
        'difficulty',
        'language',
        'starter_code',
        'is_archived',
    ];

    protected $casts = [
        'is_global' => 'boolean',
        'is_archived' => 'boolean',
        'options' => 'json',
        'correct_answer' => 'json',
        'score' => 'integer',
    ];

    public function group()
    {
        return $this->belongsTo(QuestionGroup::class, 'question_group_id');
    }

    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    public function testCases()
    {
        return $this->hasMany(AssessmentTestCase::class, 'question_id');
    }

    public function getTypeAttribute($value)
    {
        $map = [
            'multiple_choice' => 'mcq',
            'multiple_select' => 'multiselect',
            'coding_challenge' => 'coding',
        ];
        return $map[$value] ?? $value;
    }

    public function setTypeAttribute($value)
    {
        $map = [
            'mcq' => 'multiple_choice',
            'multiselect' => 'multiple_select',
            'coding' => 'coding_challenge',
        ];
        $this->attributes['type'] = $map[$value] ?? $value;
    }
}
