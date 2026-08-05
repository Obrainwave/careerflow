<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AdCode extends Model
{
    protected $fillable = [
        'name',
        'ad_type',
        'code',
        'position',
        'pages',
        'is_active',
        'priority',
        'notes',
    ];

    protected $casts = [
        'pages' => 'array',
        'is_active' => 'boolean',
        'priority' => 'integer',
    ];

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeForPage($query, $page)
    {
        return $query->where(function ($q) use ($page) {
            $q->whereJsonContains('pages', $page)
              ->orWhereJsonContains('pages', 'all');
        });
    }

    public function scopeAtPosition($query, $position)
    {
        return $query->where('position', $position);
    }
}
