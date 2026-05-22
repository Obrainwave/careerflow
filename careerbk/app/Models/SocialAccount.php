<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SocialAccount extends Model {
    use HasFactory;

    protected $fillable = [
        'platform', 'provider_id', 'access_token', 'refresh_token',
        'expires_at', 'pages_data'
    ];

    protected $casts = [
        'pages_data' => 'array',
        'expires_at' => 'datetime',
    ];
}
