<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CompanyCredit extends Model
{
    protected $fillable = [
        'company_id',
        'company_subscription_id',
        'credit_type',
        'credit_limit',
        'credit_used',
    ];

    public function company()
    {
        return $this->belongsTo(Company::class);
    }
}
