<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SearchQueryLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'query',
        'results_count',
        'location',
        'metadata',
        'created_at',
    ];

    protected $casts = [
        'metadata' => 'json',
        'created_at' => 'datetime',
    ];

    protected static function boot()
    {
        parent::boot();
        static::creating(function ($model) {
            $model->created_at = $model->created_at ?? now();
        });
    }
}
