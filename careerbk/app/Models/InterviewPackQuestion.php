<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class InterviewPackQuestion extends Model
{
    protected $fillable = [
        'interview_pack_id',
        'question',
        'expected_response',
        'explanation',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function pack()
    {
        return $this->belongsTo(InterviewPack::class, 'interview_pack_id');
    }
}
