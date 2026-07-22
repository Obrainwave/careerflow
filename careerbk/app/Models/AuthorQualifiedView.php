<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AuthorQualifiedView extends Model
{
    use HasFactory;

    protected $fillable = [
        'blog_post_id',
        'author_id',
        'visitor_fingerprint',
        'visitor_ip',
        'is_qualified',
        'qualified_at',
        'read_seconds',
        'scroll_depth',
        'earnings_processed_at',
        'is_flagged',
        'flag_reason',
    ];

    protected $casts = [
        'is_qualified' => 'boolean',
        'is_flagged' => 'boolean',
        'qualified_at' => 'datetime',
        'earnings_processed_at' => 'datetime',
        'scroll_depth' => 'decimal:2',
    ];

    public function blogPost()
    {
        return $this->belongsTo(BlogPost::class);
    }

    public function author()
    {
        return $this->belongsTo(Author::class);
    }
}
