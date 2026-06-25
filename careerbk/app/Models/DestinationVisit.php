<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DestinationVisit extends Model
{
    protected $table = 'destination_visits';

    protected $fillable = [
        'destination_id',
        'session_id',
        'visitor_ip',
        'referrer',
        'read_duration',
        'bounce',
        'ad_clicked',
        'ad_revenue',
    ];

    protected $casts = [
        'bounce' => 'boolean',
        'ad_clicked' => 'boolean',
        'ad_revenue' => 'decimal:4',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    /**
     * Get the destination associated with the visit.
     */
    public function destination(): BelongsTo
    {
        return $this->belongsTo(Destination::class, 'destination_id');
    }
}
