<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Log;
use App\Services\SubscriptionService;

class Company extends Model
{
    protected $fillable = [
        'user_id',
        'name',
        'slug',
        'logo',
        'website',
        'contact_person',
        'contact_phone',
        'contact_email',
        'address',
        'description',
        'profile_views',
    ];

    protected static function booted()
    {
        static::created(function ($company) {
            try {
                app(SubscriptionService::class)->assignDefaultPlan($company);
            } catch (\Exception $e) {
                Log::error("Failed to auto-assign default subscription plan on company create: " . $e->getMessage());
            }
        });
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function jobPostings()
    {
        return $this->hasMany(JobPosting::class);
    }

    public function transactions()
    {
        return $this->hasMany(Transaction::class);
    }

    public function subscriptions()
    {
        return $this->hasMany(CompanySubscription::class);
    }

    public function activeSubscription()
    {
        return $this->hasOne(CompanySubscription::class)->where('status', 'active')->latestOfMany();
    }

    public function interviewers()
    {
        return $this->belongsToMany(User::class, 'company_interviewers');
    }

    public function reviews()
    {
        return $this->hasMany(CompanyReview::class);
    }

    public function followers()
    {
        return $this->belongsToMany(User::class, 'company_followers')->withTimestamps();
    }
}

