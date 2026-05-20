<?php

namespace App\Events;

use App\Models\Resume;
use Illuminate\Broadcasting\Channel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ResumePdfProgress implements ShouldBroadcast
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public Resume $resume,
        public int $progress,
        public string $message
    ) {}

    public function broadcastOn(): Channel
    {
        return new Channel("resume.{$this->resume->id}");
    }

    public function broadcastWith(): array
    {
        return [
            'resume_id' => $this->resume->id,
            'progress'  => $this->progress,
            'message'   => $this->message,
            'status'    => $this->resume->status,
        ];
    }
}
