<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AdminContactReveal extends Model
{
    protected $fillable = [
        'job_posting_id',
        'user_id',
        'revealed_at',
    ];

    protected $casts = [
        'revealed_at' => 'datetime',
    ];

    public function jobPosting()
    {
        return $this->belongsTo(JobPosting::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
