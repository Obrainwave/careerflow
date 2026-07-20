<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class InterviewPack extends Model
{
    protected $fillable = [
        'title',
        'slug',
        'description',
        'meta_title',
        'meta_description',
        'estimated_read_time',
        'views_count',
        'is_published',
        'created_by',
    ];

    protected $casts = [
        'is_published' => 'boolean',
    ];

    public function questions()
    {
        return $this->hasMany(InterviewPackQuestion::class)->orderBy('sort_order');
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

        static::creating(function ($pack) {
            if (empty($pack->slug)) {
                $pack->slug = Str::slug($pack->title);
            }
        });
    }
}
