<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AiProvider extends Model
{
    protected $fillable = [
        'name',
        'driver',
        'base_url',
        'api_key',
        'model',
        'type', // text, embedding
        'priority',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'priority' => 'integer',
    ];

    /**
     * Scope a query to only include active providers.
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope a query by type and ordered by priority.
     */
    public function scopeByType($query, string $type)
    {
        return $query->where('type', $type)->orderBy('priority', 'asc');
    }
}
