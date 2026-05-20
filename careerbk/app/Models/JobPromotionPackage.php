<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JobPromotionPackage extends Model
{
    protected $fillable = [
        'name',
        'price_ngn_per_day',
        'price_usd_per_day',
        'description',
        'features',
        'is_active',
        'sort_order',
    ];

    protected $casts = [
        'price_ngn_per_day' => 'decimal:2',
        'price_usd_per_day' => 'decimal:4',
        'features' => 'json',
        'is_active' => 'boolean',
    ];

    public function promotions()
    {
        return $this->hasMany(JobPromotion::class);
    }
}
