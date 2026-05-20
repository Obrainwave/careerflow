<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ScrapingSession extends Model
{
    protected $fillable = ['type', 'status', 'total_targets', 'processed_targets', 'successful_targets', 'failed_targets', 'completed_at'];


    protected $casts = [
        'completed_at' => 'datetime',
    ];

    public function scopeActive($query)
    {
        return $query->whereIn('status', ['pending', 'running']);
    }
}
