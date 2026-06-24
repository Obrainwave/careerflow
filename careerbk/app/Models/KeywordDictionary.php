<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class KeywordDictionary extends Model
{
    protected $fillable = [
        'keyword',
        'synonyms',
    ];

    protected $casts = [
        'synonyms' => 'array',
    ];
}
