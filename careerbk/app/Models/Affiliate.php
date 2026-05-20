<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Affiliate extends Model
{
    protected $fillable = [
        'name',
        'type',
        'deep_link',
        'destination_id',
        'metadata',
        'priority',
        'is_active',
    ];

    protected $casts = [
        'metadata' => 'json',
        'is_active' => 'boolean',
        'priority' => 'integer',
    ];

    public function destination()
    {
        return $this->belongsTo(Destination::class);
    }
}
