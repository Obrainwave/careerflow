<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, HasApiTokens;

    protected $fillable = [
        'name',
        'email',
        'password',
        'phone',
        'website',
        'account',
        'admin',
        'about',
        'location',
        'avatar',
        'gender',
        'dob',
        'verification_code',
        'verification_expires_at',
        'suspended_at',
        'google_id',
        'github_id',
        'email_verified_at',
        'is_auto_generated',
    ];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'verification_expires_at' => 'datetime',
            'suspended_at' => 'datetime',
            'last_weekly_digest_sent_at' => 'datetime',
            'password'          => 'hashed',
            'admin'             => 'boolean',
            'is_auto_generated' => 'boolean',
        ];
    }

    // --- Role Helpers ---

    public function isAuthor(): bool
    {
        return (int)$this->account === 4;
    }

    public function isAdmin(): bool
    {
        return in_array((int)$this->account, [5, 9]);
    }

    public function isSuperAdmin(): bool
    {
        return (int)$this->account === 9;
    }

    public function isCompany(): bool
    {
        return (int)$this->account === 2;
    }

    public function isUser(): bool
    {
        return (int)$this->account === 1;
    }

    public function isInterviewer(): bool
    {
        return (int)$this->account === 3;
    }

    public function roleName(): string
    {
        return match ((int) $this->account) {
            9 => 'superadmin',
            5 => 'admin',
            4 => 'author',
            3 => 'interviewer',
            2 => 'company',
            default => 'user',
        };
    }

    public function applications()
    {
        return $this->hasMany(JobApplication::class);
    }

    public function settings()
    {
        return $this->hasOne(UserSetting::class);
    }

    public function savedJobs()
    {
        return $this->hasMany(SavedJob::class);
    }

    public function comments()
    {
        return $this->hasMany(BlogComment::class);
    }

    public function company()
    {
        return $this->hasOne(Company::class);
    }

    public function candidate()
    {
        return $this->hasOne(Candidate::class);
    }

    public function author()
    {
        return $this->hasOne(Author::class);
    }

    /**
     * Get or create user settings dynamically.
     */
    public function getSettingsAttribute()
    {
        $settings = $this->settings()->first();
        if (!$settings) {
            $userType = $this->isCompany() ? 'employer' : 'candidate';
            $defaultCurrency = 'USD';
            if (request()) {
                $defaultCurrency = app(\App\Services\CurrencyService::class)->detectVisitorCurrency(request());
            }

            $settings = $this->settings()->create([
                'user_type' => $userType,
                'currency' => $defaultCurrency,
                'receive_chats' => true,
                'receive_updates' => true,
                'preferences' => [
                    'receive_employer_emails' => true,
                    'send_sponsor_emails' => true,
                    'show_image_in_comments' => true,
                    'weekly_job_updates_alert' => true,
                    'weekly_travel_updates_alert' => true,
                    'new_job_post_alert' => false,
                    'weekly_blog_updates_alert' => true,
                ]
            ]);
        }
        return $settings;
    }

    public function companyInterviewers()
    {
        return $this->belongsToMany(Company::class, 'company_interviewers');
    }

    public function assignedJobs()
    {
        return $this->belongsToMany(JobPosting::class, 'interviewer_job_posting');
    }

    public function companyReviews()
    {
        return $this->hasMany(CompanyReview::class);
    }

    public function followedCompanies()
    {
        return $this->belongsToMany(Company::class, 'company_followers')->withTimestamps();
    }
}

