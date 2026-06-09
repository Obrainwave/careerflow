<?php

namespace App\Services;

use App\Models\CandidateTimelineEvent;

class TimelineService
{
    /**
     * Append a new event to the candidate's timeline.
     */
    public function log(int $applicationId, string $eventType, ?array $metadata = null, ?int $performedBy = null): CandidateTimelineEvent
    {
        return CandidateTimelineEvent::create([
            'application_id' => $applicationId,
            'event_type' => $eventType,
            'metadata' => $metadata,
            'performed_by' => $performedBy,
            'created_at' => now(),
        ]);
    }
}
