<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SocialPost extends Model {
    use HasFactory;

    protected $fillable = [
        'entity_type', 'entity_id', 'platforms', 'content', 'image',
        'scheduled_at', 'status', 'error_message'
    ];

    protected $casts = [
        'platforms' => 'array',
        'scheduled_at' => 'datetime',
    ];

    public function entity() {
        return $this->morphTo();
    }
}
