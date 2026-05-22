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
    ];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'verification_expires_at' => 'datetime',
            'suspended_at' => 'datetime',
            'password'          => 'hashed',
            'admin'             => 'boolean',
        ];
    }

    // --- Role Helpers ---

    public function isAdmin(): bool
    {
        return in_array($this->account, [5, 9]);
    }

    public function isSuperAdmin(): bool
    {
        return $this->account === 9;
    }

    public function isCompany(): bool
    {
        return $this->account === 2;
    }

    public function isUser(): bool
    {
        return $this->account === 1;
    }

    public function roleName(): string
    {
        return match ($this->account) {
            9 => 'superadmin',
            5 => 'admin',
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

    /**
     * Get or create user settings dynamically.
     */
    public function getSettingsAttribute()
    {
        $settings = $this->settings()->first();
        if (!$settings) {
            $userType = $this->isCompany() ? 'employer' : 'candidate';
            $settings = $this->settings()->create([
                'user_type' => $userType,
                'currency' => 'NGN',
                'receive_chats' => true,
                'receive_updates' => true,
                'preferences' => [
                    'receive_employer_emails' => true,
                    'send_sponsor_emails' => true,
                    'show_image_in_comments' => true,
                ]
            ]);
        }
        return $settings;
    }
}
