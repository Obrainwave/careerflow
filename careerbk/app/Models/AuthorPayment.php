<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AuthorPayment extends Model
{
    use HasFactory;

    protected $fillable = [
        'author_id',
        'wallet_id',
        'amount',
        'payment_channel',
        'reference',
        'note',
        'status',
        'paid_at',
    ];

    protected $casts = [
        'status' => 'string',
        'amount' => 'decimal:2',
        'paid_at' => 'datetime',
    ];

    public function author()
    {
        return $this->belongsTo(Author::class);
    }

    public function wallet()
    {
        return $this->belongsTo(Wallet::class);
    }
}
