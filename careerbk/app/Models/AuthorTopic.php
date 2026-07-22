<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AuthorTopic extends Model
{
    use HasFactory;

    protected $fillable = [
        'category_id',
        'topic',
        'description',
        'amount',
        'author_limit',
        'min_words',
        'accepted_plagiarism_percentage',
        'views_amount_per_100',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'amount' => 'decimal:2',
        'views_amount_per_100' => 'decimal:2',
        'accepted_plagiarism_percentage' => 'decimal:2',
    ];

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function selections()
    {
        return $this->hasMany(AuthorTopicSelection::class, 'topic_id');
    }

    public function submissions()
    {
        return $this->hasMany(ContentSubmission::class, 'topic_id');
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function availableSlots(): int
    {
        return max(0, $this->author_limit - $this->selections()->count());
    }

    public function hasAvailableSlot(): bool
    {
        return $this->availableSlots() > 0;
    }
}
