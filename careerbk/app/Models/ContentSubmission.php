<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class ContentSubmission extends Model
{
    use HasFactory;

    protected $fillable = [
        'author_id',
        'topic_id',
        'category_id',
        'title',
        'slug',
        'content',
        'excerpt',
        'image',
        'word_count',
        'status',
        'rejection_note',
        'can_resubmit',
        'blog_post_id',
        'similarity_results',
        'tags',
        'approved_at',
        'rejected_at',
    ];

    protected $casts = [
        'can_resubmit' => 'boolean',
        'similarity_results' => 'array',
        'tags' => 'array',
        'approved_at' => 'datetime',
        'rejected_at' => 'datetime',
    ];

    protected static function booted()
    {
        static::creating(function ($submission) {
            if (empty($submission->slug)) {
                $base = Str::slug($submission->title);
                $slug = $base;
                $count = 1;
                while (static::where('slug', $slug)->exists()) {
                    $slug = $base . '-' . $count++;
                }
                $submission->slug = $slug;
            }
        });
    }

    public function author()
    {
        return $this->belongsTo(Author::class);
    }

    public function topic()
    {
        return $this->belongsTo(AuthorTopic::class);
    }

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function blogPost()
    {
        return $this->belongsTo(BlogPost::class);
    }
}
