<?php

namespace App\Http\Controllers\Api\Candidate;

use App\Http\Controllers\Controller;
use App\Models\CandidateAttempt;
use App\Services\ProctoringService;
use Illuminate\Http\Request;

class ProctoringController extends Controller
{
    private $proctoringService;

    public function __construct(ProctoringService $proctoringService)
    {
        $this->proctoringService = $proctoringService;
    }

    private function getAttempt(Request $request, $attemptId): CandidateAttempt
    {
        $attempt = CandidateAttempt::where('id', $attemptId)
            ->whereHas('application', function ($q) use ($request) {
                $q->where('user_id', $request->user()->id);
            })
            ->firstOrFail();

        if (in_array($attempt->status, ['submitted', 'graded', 'expired'])) {
            abort(403, 'Assessment has already been completed.');
        }

        return $attempt;
    }

    public function snapshot(Request $request, $id, $attemptId)
    {
        $request->validate([
            'image' => 'required|file|mimes:jpeg,png,jpg|max:5120',
        ]);

        $attempt = $this->getAttempt($request, $attemptId);
        
        if ($attempt->assessment->proctoring_mode !== 'snapshot') {
            return response()->json(['message' => 'Proctoring mode is not set to snapshot.'], 400);
        }

        $this->proctoringService->storeSnapshot($attempt, $request->file('image'));

        return response()->json(['message' => 'Snapshot saved successfully.']);
    }

    public function chunk(Request $request, $id, $attemptId)
    {
        $request->validate([
            'video' => 'required|file|mimes:webm,mp4|max:20480',
            'chunk_index' => 'required|integer|min:0',
        ]);

        $attempt = $this->getAttempt($request, $attemptId);

        if ($attempt->assessment->proctoring_mode !== 'video') {
            return response()->json(['message' => 'Proctoring mode is not set to video.'], 400);
        }

        $this->proctoringService->storeVideoChunk($attempt, $request->file('video'), $request->input('chunk_index'));

        return response()->json(['message' => 'Chunk saved successfully.']);
    }

    public function event(Request $request, $id, $attemptId)
    {
        $request->validate([
            'event_type' => 'required|string|in:tab_switch,window_blur,camera_disconnect,mic_disconnect',
            'metadata'   => 'nullable|array',
        ]);

        $attempt = $this->getAttempt($request, $attemptId);

        if ($attempt->assessment->proctoring_mode === 'disabled') {
            return response()->json(['message' => 'Proctoring is disabled.'], 400);
        }

        $this->proctoringService->logEvent($attempt, $request->input('event_type'), $request->input('metadata'));

        return response()->json(['message' => 'Event logged successfully.']);
    }
}
