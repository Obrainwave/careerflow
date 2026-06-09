<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ApplicationRating extends Model
{
    protected $fillable = [
        'application_id',
        'rated_by',
        'rating',
        'feedback',
    ];

    protected $casts = [
        'rating' => 'integer',
    ];

    public function application()
    {
        return $this->belongsTo(JobApplication::class, 'application_id');
    }

    public function rater()
    {
        return $this->belongsTo(User::class, 'rated_by');
    }
}
