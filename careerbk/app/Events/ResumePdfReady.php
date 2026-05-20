<?php

namespace App\Events;

use App\Models\Resume;
use Illuminate\Broadcasting\Channel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ResumePdfReady implements ShouldBroadcast
{
    use Dispatchable, SerializesModels;

    public function __construct(public Resume $resume)
    {
    }

    /**
     * The channel to broadcast on. Use a private channel keyed to the resume ID.
     */
    public function broadcastOn(): Channel
    {
        return new Channel("resume.{$this->resume->id}");
    }

    /**
     * The data to broadcast.
     */
    public function broadcastWith(): array
    {
        return [
            'resume_id' => $this->resume->id,
            'status'    => $this->resume->status,
            'pdf_url'   => $this->resume->pdf_path
                ? route('resume.download', $this->resume->id)
                : null,
        ];
    }
}
