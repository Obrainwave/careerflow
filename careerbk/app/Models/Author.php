<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Author extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'name',
        'specialty',
        'social_media',
        'website',
        'about',
        'avatar',
        'user_id',
        'is_approved',
        'approved_at',
    ];

    protected $casts = [
        'social_media' => 'array',
        'is_approved' => 'boolean',
        'approved_at' => 'datetime',
    ];

    public function blogPosts()
    {
        return $this->hasMany(BlogPost::class, 'author_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function wallet()
    {
        return $this->morphOne(Wallet::class, 'owner');
    }

    public function paymentInfo()
    {
        return $this->hasOne(AuthorPaymentInfo::class);
    }

    public function payments()
    {
        return $this->hasMany(AuthorPayment::class);
    }

    public function topics()
    {
        return $this->belongsToMany(AuthorTopic::class, 'author_topic_selections', 'author_id', 'topic_id');
    }

    public function topicSelections()
    {
        return $this->hasMany(AuthorTopicSelection::class);
    }

    public function submissions()
    {
        return $this->hasMany(ContentSubmission::class);
    }

    public function qualifiedViews()
    {
        return $this->hasMany(AuthorQualifiedView::class);
    }

    public function isProfileComplete(): bool
    {
        return !empty($this->avatar)
            && !empty($this->name)
            && !empty($this->title)
            && !empty($this->specialty)
            && !empty($this->about)
            && is_array($this->social_media)
            && count($this->social_media) >= 2;
    }
}
