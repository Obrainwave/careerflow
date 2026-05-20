<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WebVitalLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'name',
        'value',
        'path',
        'metric_id',
        'created_at',
    ];

    protected $casts = [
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
