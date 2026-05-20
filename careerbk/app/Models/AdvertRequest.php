<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AdvertRequest extends Model
{
    protected $fillable = [
        'name',
        'company_name',
        'email',
        'phone_number',
        'message',
        'status',
    ];
}
