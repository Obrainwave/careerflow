<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ApplicationNote extends Model
{
    protected $fillable = [
        'application_id',
        'author_id',
        'body',
        'tagged_user_ids',
    ];

    protected $casts = [
        'tagged_user_ids' => 'json',
    ];

    public function application()
    {
        return $this->belongsTo(JobApplication::class, 'application_id');
    }

    public function author()
    {
        return $this->belongsTo(User::class, 'author_id');
    }
}
