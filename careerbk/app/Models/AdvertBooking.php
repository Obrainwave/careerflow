<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Carbon\Carbon;

class AdvertBooking extends Model
{
    protected $fillable = [
        'advert_slot_id',
        'company_id',
        'advertiser_name',
        'advertiser_email',
        'advertiser_phone',
        'transaction_id',
        'media_file',
        'media_url',
        'days_purchased',
        'currency_paid',
        'amount_paid',
        'starts_at',
        'ends_at',
        'status',
        'admin_notes',
    ];

    protected $casts = [
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
        'amount_paid' => 'decimal:4',
    ];

    public function advertSlot()
    {
        return $this->belongsTo(AdvertSlot::class);
    }

    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    public function transaction()
    {
        return $this->belongsTo(Transaction::class);
    }

    /**
     * Check if the booking is currently active.
     */
    public function isActive(): bool
    {
        if ($this->status !== 'active') {
            return false;
        }

        if ($this->starts_at && Carbon::now()->lessThan($this->starts_at)) {
            return false;
        }

        if ($this->ends_at && Carbon::now()->greaterThan($this->ends_at)) {
            return false;
        }

        return true;
    }
}
