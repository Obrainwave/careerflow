<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserSetting extends Model
{
    protected $fillable = [
        'user_id',
        'user_type',
        'currency',
        'receive_chats',
        'receive_updates',
        'preferences',
    ];

    protected $casts = [
        'receive_chats' => 'boolean',
        'receive_updates' => 'boolean',
        'preferences' => 'json',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
