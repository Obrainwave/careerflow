<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Carbon\Carbon;

class CompanySubscription extends Model
{
    protected $fillable = [
        'company_id',
        'pricing_plan_id',
        'status',
        'starts_at',
        'expires_at',
        'transaction_id',
    ];

    protected $casts = [
        'starts_at' => 'datetime',
        'expires_at' => 'datetime',
    ];

    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    public function pricingPlan()
    {
        return $this->belongsTo(PricingPlan::class);
    }

    public function transaction()
    {
        return $this->belongsTo(Transaction::class);
    }

    /**
     * Check if the subscription is currently active.
     */
    public function isActive(): bool
    {
        if ($this->status !== 'active') {
            return false;
        }

        if ($this->expires_at && Carbon::now()->greaterThan($this->expires_at)) {
            return false;
        }

        return true;
    }

    /**
     * Check if a feature flag is enabled.
     */
    public function hasFeature(string $key): bool
    {
        if (!$this->isActive() || !$this->pricingPlan) {
            return false;
        }

        $features = $this->pricingPlan->features ?? [];
        return isset($features[$key]) && filter_var($features[$key], FILTER_VALIDATE_BOOLEAN) === true;
    }

    /**
     * Get the threshold value for a key limit.
     */
    public function getLimit(string $key, int $default = 0): int
    {
        if (!$this->isActive() || !$this->pricingPlan) {
            return 0;
        }

        $features = $this->pricingPlan->features ?? [];
        return isset($features[$key]) ? (int) $features[$key] : $default;
    }
}
