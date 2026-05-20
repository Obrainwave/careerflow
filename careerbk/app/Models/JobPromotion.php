<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Carbon\Carbon;

class JobPromotion extends Model
{
    protected $fillable = [
        'job_posting_id',
        'job_promotion_package_id',
        'company_id',
        'transaction_id',
        'days_purchased',
        'currency_paid',
        'amount_paid',
        'starts_at',
        'ends_at',
        'status',
    ];

    protected $casts = [
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
        'amount_paid' => 'decimal:4',
    ];

    public function jobPosting()
    {
        return $this->belongsTo(JobPosting::class);
    }

    public function promotionPackage()
    {
        return $this->belongsTo(JobPromotionPackage::class, 'job_promotion_package_id');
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
     * Check if the promotion is currently active.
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
