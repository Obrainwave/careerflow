<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmailCampaign extends Model
{
    protected $fillable = [
        'subject',
        'html_content',
        'target_audience',
        'format',
        'status',
        'total_recipients',
        'delivered_count',
        'failed_count',
        'scheduled_at',
        'sent_at',
    ];

    protected $casts = [
        'scheduled_at' => 'datetime',
        'sent_at' => 'datetime',
    ];

    public function logs()
    {
        return $this->hasMany(EmailCampaignLog::class);
    }
}
