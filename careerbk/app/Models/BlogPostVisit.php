<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BlogPostVisit extends Model
{
    protected $table = 'blog_visits';

    protected $fillable = [
        'blog_post_id',
        'session_id',
        'visitor_ip',
        'referrer',
        'read_duration',
        'bounce',
        'ad_clicked',
        'ad_revenue',
    ];

    protected $casts = [
        'bounce' => 'boolean',
        'ad_clicked' => 'boolean',
        'ad_revenue' => 'decimal:4',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    /**
     * Get the blog post associated with the visit.
     */
    public function blogPost(): BelongsTo
    {
        return $this->belongsTo(BlogPost::class, 'blog_post_id');
    }
}
