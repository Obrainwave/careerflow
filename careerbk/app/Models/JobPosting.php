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
        'pipeline_id',
        'pipeline_snapshot',
        'ai_scoring_enabled',
        'keyword_scoring_enabled',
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
        'pipeline_snapshot' => 'json',
        'ai_scoring_enabled' => 'boolean',
        'keyword_scoring_enabled' => 'boolean',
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

    public function pipeline()
    {
        return $this->belongsTo(RecruitmentPipeline::class, 'pipeline_id');
    }

    public function socialPosts()
    {
        return $this->morphMany(SocialPost::class, 'entity');
    }

    public function assignedInterviewers()
    {
        return $this->belongsToMany(User::class, 'interviewer_job_posting');
    }

    /**
     * Boot the model.
     */
    protected static function boot()
    {
        parent::boot();

        static::created(function ($post) {
            if ($post->is_active && ($post->status === 'published' || $post->status === 'approved')) {
                // Submit to Google (jobs only)
                \App\Jobs\SendGoogleIndexingRequest::dispatch(config('app.frontend_url') . '/jobs/' . $post->slug, 'URL_UPDATED');
                // Submit to Bing via IndexNow
                \App\Jobs\SendIndexNowRequest::dispatch([config('app.frontend_url') . '/jobs/' . $post->slug]);

                static::notifyCompanyFollowers($post);
            }
        });

        static::updated(function ($post) {
            $isPublicNow = $post->is_active && ($post->status === 'published' || $post->status === 'approved');
            $wasPublicBefore = $post->getOriginal('is_active') && ($post->getOriginal('status') === 'published' || $post->getOriginal('status') === 'approved');

            if ($isPublicNow) {
                // Submit to Google (jobs only)
                \App\Jobs\SendGoogleIndexingRequest::dispatch(config('app.frontend_url') . '/jobs/' . $post->slug, 'URL_UPDATED');
                // Submit to Bing via IndexNow for updated/created job
                \App\Jobs\SendIndexNowRequest::dispatch([config('app.frontend_url') . '/jobs/' . $post->slug]);

                if (!$wasPublicBefore) {
                    static::notifyCompanyFollowers($post);
                }
            } elseif ($wasPublicBefore && !$isPublicNow) {
                \App\Jobs\SendGoogleIndexingRequest::dispatch(config('app.frontend_url') . '/jobs/' . $post->slug, 'URL_DELETED');
                \App\Jobs\SendIndexNowRequest::dispatch([config('app.frontend_url') . '/jobs/' . $post->slug]);
            }
        });

        static::deleted(function ($post) {
            \App\Jobs\SendGoogleIndexingRequest::dispatch(config('app.frontend_url') . '/jobs/' . $post->slug, 'URL_DELETED');
            \App\Jobs\SendIndexNowRequest::dispatch([config('app.frontend_url') . '/jobs/' . $post->slug]);
        });
    }

    protected static function notifyCompanyFollowers($post)
    {
        try {
            if ($post->company && $post->company->followers()->count() > 0) {
                foreach ($post->company->followers as $follower) {
                    \Illuminate\Support\Facades\Mail::to($follower->email)->queue(new \App\Mail\NewJobPostFollowerAlertMail($post, $follower));
                }
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed to notify company followers: ' . $e->getMessage());
        }
    }
}
