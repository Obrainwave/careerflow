<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OfferLetter extends Model
{
    protected $fillable = [
        'application_id',
        'issued_by',
        'salary_offered',
        'currency',
        'start_date',
        'letter_body',
        'pdf_path',
        'status',
        'candidate_response_at',
        'issued_at',
    ];

    protected $casts = [
        'salary_offered' => 'decimal:2',
        'start_date' => 'date',
        'candidate_response_at' => 'datetime',
        'issued_at' => 'datetime',
    ];

    public function application()
    {
        return $this->belongsTo(JobApplication::class, 'application_id');
    }

    public function issuer()
    {
        return $this->belongsTo(User::class, 'issued_by');
    }
}
