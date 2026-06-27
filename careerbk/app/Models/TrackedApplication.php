<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TrackedApplication extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'company',
        'position',
        'application_date',
        'source',
        'salary_min',
        'salary_max',
        'salary_currency',
        'status',
        'notes',
        'follow_up_date',
    ];

    protected $casts = [
        'application_date' => 'date:Y-m-d',
        'follow_up_date' => 'date:Y-m-d',
        'salary_min' => 'integer',
        'salary_max' => 'integer',
    ];

    public function user()
    {
        return $table = $this->belongsTo(User::class);
    }
}
