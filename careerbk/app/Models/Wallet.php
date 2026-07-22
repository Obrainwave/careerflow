<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class Wallet extends Model
{
    use HasFactory;

    protected $fillable = [
        'owner_type',
        'owner_id',
        'balance',
        'total_earned',
        'total_paid',
    ];

    protected $casts = [
        'balance' => 'decimal:2',
        'total_earned' => 'decimal:2',
        'total_paid' => 'decimal:2',
    ];

    public function owner()
    {
        return $this->morphTo();
    }

    public function transactions()
    {
        return $this->hasMany(WalletTransaction::class);
    }

    public function credit(float $amount, string $source, string $description, ?int $referenceId = null): WalletTransaction
    {
        return DB::transaction(function () use ($amount, $source, $description, $referenceId) {
            $balanceBefore = $this->balance;
            
            $this->increment('balance', $amount);
            $this->increment('total_earned', $amount);
            
            $this->refresh();
            
            return $this->transactions()->create([
                'type' => 'credit',
                'source' => $source,
                'amount' => $amount,
                'balance_before' => $balanceBefore,
                'balance_after' => $this->balance,
                'reference_id' => $referenceId,
                'description' => $description,
            ]);
        });
    }

    public function debit(float $amount, string $source, string $description, ?int $referenceId = null): WalletTransaction
    {
        return DB::transaction(function () use ($amount, $source, $description, $referenceId) {
            $balanceBefore = $this->balance;
            
            $this->decrement('balance', $amount);
            $this->increment('total_paid', $amount);
            
            $this->refresh();
            
            return $this->transactions()->create([
                'type' => 'debit',
                'source' => $source,
                'amount' => $amount,
                'balance_before' => $balanceBefore,
                'balance_after' => $this->balance,
                'reference_id' => $referenceId,
                'description' => $description,
            ]);
        });
    }
}
