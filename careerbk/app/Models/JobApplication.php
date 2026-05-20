<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JobApplication extends Model
{
    protected $fillable = [
        'job_posting_id',
        'user_id',
        'resume_id',
        'cover_letter',
        'stage',
        'employer_notes',
        'stage_changed_at',
        'last_notified_stage',
        'last_notified_at',
        'ip_address',
        'country',
        'state',
    ];

    protected $casts = [
        'stage_changed_at' => 'datetime',
        'last_notified_at' => 'datetime',
    ];

    const STAGE_APPLIED = 'applied';
    const STAGE_SHORTLISTED = 'shortlisted';
    const STAGE_INTERVIEW = 'interview';
    const STAGE_OFFER = 'offer';
    const STAGE_HIRED = 'hired';
    const STAGE_REJECTED = 'rejected';

    public static function getStages(): array
    {
        return [
            self::STAGE_APPLIED,
            self::STAGE_SHORTLISTED,
            self::STAGE_INTERVIEW,
            self::STAGE_OFFER,
            self::STAGE_HIRED,
            self::STAGE_REJECTED,
        ];
    }

    public function jobPosting(): BelongsTo
    {
        return $this->belongsTo(JobPosting::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function resume(): BelongsTo
    {
        return $this->belongsTo(Resume::class);
    }
}
