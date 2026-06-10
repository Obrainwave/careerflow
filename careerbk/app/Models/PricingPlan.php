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
        'is_active',
    ];

    protected $casts = [
        'price' => 'decimal:2',
        'price_ngn' => 'decimal:2',
        'price_usd' => 'decimal:4',
        'is_default' => 'boolean',
        'is_active' => 'boolean',
    ];

    protected $with = [];
    protected $appends = ['features'];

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

    // Provide a `features` virtual attribute reconstructed from the plan_features table
    public function getFeaturesAttribute()
    {
        $features = [];
        if ($this->relationLoaded('planFeatures')) {
            $items = $this->planFeatures;
        } else {
            $items = $this->planFeatures()->get();
        }

        foreach ($items as $item) {
            $val = $item->value;
            if ($val === 'true') {
                $cast = true;
            } elseif ($val === 'false') {
                $cast = false;
            } elseif (is_numeric($val)) {
                // Decide between int and float
                $cast = (strpos($val, '.') !== false) ? (float)$val : (int)$val;
            } else {
                $cast = $val;
            }
            $features[$item->key] = $cast;
        }

        return $features;
    }
}
