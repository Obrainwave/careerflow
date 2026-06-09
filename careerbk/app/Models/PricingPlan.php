<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PricingPlan extends Model
{
    protected $fillable = [
        'name',
        'price',
        'currency',
        'type',
        'plan_type',
        'is_default',
        'sort_order',
        'price_ngn',
        'price_usd',
        'duration_days',
        'description',
        'features',
        'is_active',
    ];

    protected $casts = [
        'price' => 'decimal:2',
        'price_ngn' => 'decimal:2',
        'price_usd' => 'decimal:4',
        'is_default' => 'boolean',
        'is_active' => 'boolean',
        'features' => 'json',
    ];

    protected $with = [];

    public function transactions()
    {
        return $this->hasMany(Transaction::class);
    }

    public function subscriptions()
    {
        return $this->hasMany(CompanySubscription::class);
    }

    public function planFeatures()
    {
        return $this->hasMany(PlanFeature::class);
    }
}
