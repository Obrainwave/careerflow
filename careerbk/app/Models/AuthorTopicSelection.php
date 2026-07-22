<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AuthorTopicSelection extends Model
{
    use HasFactory;

    protected $fillable = [
        'author_id',
        'topic_id',
        'status',
        'selected_at',
    ];

    protected $casts = [
        'selected_at' => 'datetime',
    ];

    public function author()
    {
        return $this->belongsTo(Author::class);
    }

    public function topic()
    {
        return $this->belongsTo(AuthorTopic::class);
    }
}
