<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ScrapedCompany extends Model
{
    protected $fillable = [
        'name', 'email', 'phone', 'address', 'website', 'keyword', 'source_url',
    ];
}
