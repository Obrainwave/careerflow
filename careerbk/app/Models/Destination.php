<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Destination extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'country',
        'cost_of_living',
        'internet_speed',
        'description',
        'excerpt',
        'thumbnail',
        'external_link',
        'metadata',
        'is_active',
        'category_id',
    ];

    protected $casts = [
        'metadata' => 'json',
        'is_active' => 'boolean',
    ];

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function affiliates()
    {
        return $this->hasMany(Affiliate::class);
    }

    /**
     * Boot the model.
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($destination) {
            if (empty($destination->slug)) {
                $destination->slug = Str::slug($destination->name);
            }
        });
    }

    public function socialPosts()
    {
        return $this->morphMany(SocialPost::class, 'entity');
    }
}
