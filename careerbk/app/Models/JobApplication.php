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
        'pipeline_stage_id',
        'employer_notes',
        'stage_changed_at',
        'last_notified_stage',
        'last_notified_at',
        'ip_address',
        'country',
        'state',
        'status',
        'applied_at',
        'rejection_reason',
        'source',
        'notes',
        'is_viewed',
        'city_id',
        'state_id',
        'country_id',
        'email_sent',
        'email_opened',
        'keyword_score',
        'keyword_matched',
        'keyword_missing',
        'ai_score',
        'ai_recommendation',
        'ai_summary',
        'ai_strengths',
        'ai_concerns',
        'ai_scored_at',
        'ai_status',
    ];

    protected $casts = [
        'stage_changed_at' => 'datetime',
        'last_notified_at' => 'datetime',
        'applied_at' => 'datetime',
        'is_viewed' => 'boolean',
        'email_sent' => 'boolean',
        'email_opened' => 'boolean',
        'keyword_matched' => 'array',
        'keyword_missing' => 'array',
        'ai_strengths' => 'array',
        'ai_concerns' => 'array',
        'ai_scored_at' => 'datetime',
    ];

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

    public function stage(): BelongsTo
    {
        return $this->belongsTo(PipelineStage::class, 'pipeline_stage_id');
    }

    public function notes()
    {
        return $this->hasMany(ApplicationNote::class, 'application_id');
    }

    public function attempts()
    {
        return $this->hasMany(CandidateAttempt::class, 'application_id');
    }

    public function timelineEvents()
    {
        return $this->hasMany(CandidateTimelineEvent::class, 'application_id');
    }

    public function ratings()
    {
        return $this->hasMany(ApplicationRating::class, 'application_id');
    }

    public function offer()
    {
        return $this->hasOne(OfferLetter::class, 'application_id');
    }

    public function interviews()
    {
        return $this->hasMany(Interview::class, 'application_id');
    }
}
