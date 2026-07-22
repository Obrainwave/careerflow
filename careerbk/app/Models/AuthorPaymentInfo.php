<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AuthorPaymentInfo extends Model
{
    use HasFactory;

    protected $table = 'author_payment_info';

    protected $fillable = [
        'author_id',
        'bank_name',
        'bank_account_number',
        'bank_account_name',
        'swift_code',
        'paypal_email',
        'is_complete',
    ];

    protected $casts = [
        'is_complete' => 'boolean',
    ];

    public function author()
    {
        return $this->belongsTo(Author::class);
    }

    public function markComplete(): void
    {
        $hasBank = !empty($this->bank_name) && !empty($this->bank_account_number) && !empty($this->bank_account_name);
        $hasPaypal = !empty($this->paypal_email);

        $this->is_complete = $hasBank || $hasPaypal;
        $this->save();
    }
}
