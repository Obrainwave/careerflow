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
        'author_id',
        'tags',
        'sources',
    ];

    protected $casts = [
        'metadata' => 'json',
        'is_active' => 'boolean',
        'tags' => 'array',
        'sources' => 'array',
    ];

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function author()
    {
        return $this->belongsTo(Author::class);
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

        static::created(function ($destination) {
            if ($destination->is_active) {
                \App\Jobs\SendIndexNowRequest::dispatch([config('app.frontend_url') . '/travel/' . $destination->slug]);
            }
        });

        static::updated(function ($destination) {
            $isPublicNow = $destination->is_active;
            $wasPublicBefore = $destination->getOriginal('is_active');

            if ($isPublicNow) {
                \App\Jobs\SendIndexNowRequest::dispatch([config('app.frontend_url') . '/travel/' . $destination->slug]);
            } elseif ($wasPublicBefore && !$isPublicNow) {
                \App\Jobs\SendIndexNowRequest::dispatch([config('app.frontend_url') . '/travel/' . $destination->slug]);
            }
        });

        static::deleted(function ($destination) {
            \App\Jobs\SendGoogleIndexingRequest::dispatch(config('app.frontend_url') . '/travel/' . $destination->slug, 'URL_DELETED');
        });
    }

    public function visits()
    {
        return $this->hasMany(DestinationVisit::class, 'destination_id');
    }

    public function socialPosts()
    {
        return $this->morphMany(SocialPost::class, 'entity');
    }
}
