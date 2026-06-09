<?php

namespace App\Services;

use App\Models\CandidateAttempt;
use App\Models\ProctoringSession;
use App\Models\ProctoringEvent;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ProctoringService
{
    /**
     * Store a webcam snapshot for a proctoring session.
     */
    public function storeSnapshot(CandidateAttempt $attempt, UploadedFile $file): ProctoringEvent
    {
        $session = $this->getOrCreateSession($attempt, 'snapshot');
        
        $disk = $session->storage_disk ?? config('filesystems.default');
        $path = $file->store("proctoring/{$session->id}", $disk);

        return ProctoringEvent::create([
            'session_id' => $session->id,
            'event_type' => 'snapshot',
            'file_path' => $path,
            'occurred_at' => now(),
        ]);
    }

    /**
     * Store a video chunk for a proctoring session.
     */
    public function storeVideoChunk(CandidateAttempt $attempt, UploadedFile $file, int $chunkIndex): ProctoringEvent
    {
        $session = $this->getOrCreateSession($attempt, 'video');
        
        $disk = $session->storage_disk ?? config('filesystems.default');
        $filename = "chunk_" . str_pad($chunkIndex, 5, '0', STR_PAD_LEFT) . "." . $file->getClientOriginalExtension();
        $path = $file->storeAs("proctoring/{$session->id}", $filename, $disk);

        return ProctoringEvent::create([
            'session_id' => $session->id,
            'event_type' => 'video_chunk',
            'file_path' => $path,
            'metadata' => ['chunk_index' => $chunkIndex],
            'occurred_at' => now(),
        ]);
    }

    /**
     * Log a proctoring event (e.g. tab_switch, blur).
     */
    public function logEvent(CandidateAttempt $attempt, string $eventType, ?array $metadata = null): ProctoringEvent
    {
        $mode = $attempt->assessment->proctoring_mode === 'disabled' ? 'snapshot' : $attempt->assessment->proctoring_mode;
        $session = $this->getOrCreateSession($attempt, $mode);

        return ProctoringEvent::create([
            'session_id' => $session->id,
            'event_type' => $eventType,
            'metadata' => $metadata,
            'occurred_at' => now(),
        ]);
    }

    /**
     * Get or create a session for an attempt.
     */
    private function getOrCreateSession(CandidateAttempt $attempt, string $mode): ProctoringSession
    {
        if ($attempt->proctoring_session_id) {
            return ProctoringSession::find($attempt->proctoring_session_id);
        }

        $session = ProctoringSession::create([
            'attempt_id' => $attempt->id,
            'mode' => $mode,
            'storage_disk' => config('filesystems.default'),
        ]);

        $attempt->update(['proctoring_session_id' => $session->id]);

        return $session;
    }
}
