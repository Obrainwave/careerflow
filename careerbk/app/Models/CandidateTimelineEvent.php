<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CandidateTimelineEvent extends Model
{
    const UPDATED_AT = null;

    protected $fillable = [
        'application_id',
        'event_type',
        'metadata',
        'performed_by',
        'created_at',
    ];

    protected $casts = [
        'metadata' => 'json',
        'created_at' => 'datetime',
    ];

    public function application()
    {
        return $this->belongsTo(JobApplication::class, 'application_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'performed_by');
    }
}
