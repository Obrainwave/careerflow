<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JobPosting extends Model
{
    protected $fillable = [
        'category_id', 
        'company_id', 
        'title', 
        'slug', 
        'external_url', 
        'application_type', 
        'resume_required', 
        'description', 
        'location', 
        'type', 
        'salary_metadata', 
        'is_active', 
        'is_pinned', 
        'status', 
        'rejection_reason',
        'is_promoted',
        'is_homepage_featured',
        'is_advert_placed',
        'promotion_ends_at',
        'country_id',
        'state_id',
        'city_id',
    ];

    protected $casts = [
        'salary_metadata' => 'array',
        'is_active' => 'boolean',
        'is_pinned' => 'boolean',
        'resume_required' => 'boolean',
        'is_promoted' => 'boolean',
        'is_homepage_featured' => 'boolean',
        'is_advert_placed' => 'boolean',
        'promotion_ends_at' => 'datetime',
    ];

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    public function applications()
    {
        return $this->hasMany(JobApplication::class);
    }

    public function promotions()
    {
        return $this->hasMany(JobPromotion::class);
    }

    public function activePromotions()
    {
        return $this->hasMany(JobPromotion::class)->where('status', 'active');
    }

    public function country()
    {
        return $this->belongsTo(Country::class);
    }

    public function state()
    {
        return $this->belongsTo(State::class);
    }

    public function city()
    {
        return $this->belongsTo(City::class);
    }

    public function socialPosts()
    {
        return $this->morphMany(SocialPost::class, 'entity');
    }
}
