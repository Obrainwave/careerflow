<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CompanyCreditHistory extends Model
{
    protected $table = 'company_credits_history';

    protected $fillable = [
        'company_id',
        'company_subscription_id',
        'ai_credits_used',
    ];

    public function company()
    {
        return $this->belongsTo(Company::class);
    }
}
