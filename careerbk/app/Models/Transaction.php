<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Transaction extends Model
{
    protected $fillable = [
        'user_id',
        'company_id',
        'pricing_plan_id',
        'job_posting_id',
        'amount',
        'currency',
        'status',
        'gateway',
        'reference',
        'page_type',
        'metadata',
        'transactionable_type',
        'transactionable_id',
        'amount_ngn',
        'amount_usd',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'amount_ngn' => 'decimal:2',
        'amount_usd' => 'decimal:4',
        'metadata' => 'json',
    ];

    public function transactionable()
    {
        return $this->morphTo();
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    public function pricingPlan()
    {
        return $this->belongsTo(PricingPlan::class);
    }

    public function jobPosting()
    {
        return $this->belongsTo(JobPosting::class);
    }
}
