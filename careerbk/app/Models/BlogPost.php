<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class BlogPost extends Model
{
    protected $fillable = [
        'category_id', 
        'title', 
        'slug', 
        'source_url', 
        'author_name',
        'author_id',
        'content', 
        'excerpt', 
        'reading_time',
        'metadata', 
        'image',
        'source_type', 
        'is_active', 
        'status',
        'tags'
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'metadata' => 'json',
        'tags' => 'array',
    ];

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function author()
    {
        return $this->belongsTo(Author::class, 'author_id');
    }

    public function comments()
    {
        return $this->hasMany(BlogComment::class, 'blog_post_id')->orderBy('created_at', 'desc');
    }

    public function visits()
    {
        return $this->hasMany(BlogPostVisit::class, 'blog_post_id');
    }

    public function socialPosts()
    {
        return $this->morphMany(SocialPost::class, 'entity');
    }

    /**
     * Boot the model.
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($post) {
            if (empty($post->slug)) {
                $post->slug = Str::slug($post->title);
            }
        });

        static::saving(function ($post) {
            if (empty($post->reading_time) || $post->reading_time <= 0) {
                $text = strip_tags($post->content);
                $wordCount = str_word_count($text);
                $post->reading_time = max(1, ceil($wordCount / 225));
            }
        });

        static::created(function ($post) {
            if ($post->is_active && $post->status === 'published') {
                \App\Jobs\SendGoogleIndexingRequest::dispatch(config('app.frontend_url') . '/blog/' . $post->slug, 'URL_UPDATED');
            }
        });

        static::updated(function ($post) {
            $isPublicNow = $post->is_active && $post->status === 'published';
            $wasPublicBefore = $post->getOriginal('is_active') && $post->getOriginal('status') === 'published';

            if ($isPublicNow) {
                \App\Jobs\SendGoogleIndexingRequest::dispatch(config('app.frontend_url') . '/blog/' . $post->slug, 'URL_UPDATED');
            } elseif ($wasPublicBefore && !$isPublicNow) {
                \App\Jobs\SendGoogleIndexingRequest::dispatch(config('app.frontend_url') . '/blog/' . $post->slug, 'URL_DELETED');
            }
        });

        static::deleted(function ($post) {
            \App\Jobs\SendGoogleIndexingRequest::dispatch(config('app.frontend_url') . '/blog/' . $post->slug, 'URL_DELETED');
        });
    }
}
