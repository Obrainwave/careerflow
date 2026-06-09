<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProctoringEvent extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'session_id',
        'event_type',
        'file_path',
        'metadata',
        'occurred_at',
    ];

    protected $casts = [
        'metadata' => 'json',
        'occurred_at' => 'datetime',
    ];

    public function session()
    {
        return $this->belongsTo(ProctoringSession::class, 'session_id');
    }
}
