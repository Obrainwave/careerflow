<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AdvertSlot extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'placement',
        'dimensions',
        'price_ngn_per_day',
        'price_usd_per_day',
        'description',
        'is_active',
        'is_vacant',
    ];

    protected $casts = [
        'price_ngn_per_day' => 'decimal:2',
        'price_usd_per_day' => 'decimal:4',
        'is_active' => 'boolean',
        'is_vacant' => 'boolean',
    ];

    public function bookings()
    {
        return $this->hasMany(AdvertBooking::class);
    }

    public function activeBooking()
    {
        return $this->hasOne(AdvertBooking::class)->where('status', 'active');
    }
}
