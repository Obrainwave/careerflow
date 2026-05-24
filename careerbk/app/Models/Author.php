<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Author extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'name',
        'specialty',
        'social_media',
        'website',
        'about',
        'avatar'
    ];

    protected $casts = [
        'social_media' => 'array',
    ];

    public function blogPosts()
    {
        return $this->hasMany(BlogPost::class, 'author_id');
    }
}
