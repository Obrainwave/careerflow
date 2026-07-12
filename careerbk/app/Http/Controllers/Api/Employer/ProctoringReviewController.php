<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\CandidateAttempt;
use App\Models\JobPosting;
use App\Models\Company;
use App\Models\ProctoringEvent;
use App\Services\AssessmentService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProctoringReviewController extends Controller
{
    private $assessmentService;

    public function __construct(AssessmentService $assessmentService)
    {
        $this->assessmentService = $assessmentService;
    }

    private function getCompanyId(Request $request)
    {
        return Company::where('user_id', $request->user()->id)->value('id');
    }

    /**
     * Get stats and attempts for a job's assessment proctoring
     */
    public function index(Request $request, $jobId)
    {
        $companyId = $this->getCompanyId($request);
        $job = JobPosting::where('company_id', $companyId)->findOrFail($jobId);

        $query = CandidateAttempt::with(['application.user', 'assessment', 'proctoringSession'])
            ->whereHas('application', function ($q) use ($jobId) {
                $q->where('job_posting_id', $jobId);
            });

        $attempts = $query->orderBy('updated_at', 'desc')->get();

        $stats = [
            'online' => $attempts->where('status', 'in_progress')->count(),
            'submitted' => $attempts->whereIn('status', ['submitted', 'graded'])->count(),
            'not_started' => $attempts->where('status', 'pending')->count(),
        ];

        return response()->json([
            'stats' => $stats,
            'attempts' => $attempts
        ]);
    }

    /**
     * Fetch proctoring data (snapshots, chunks, events) for an attempt
     */
    public function monitor(Request $request, $id)
    {
        $companyId = $this->getCompanyId($request);

        $attempt = CandidateAttempt::with([
            'application.user',
            'application.jobPosting',
            'assessment',
            'proctoringSession.events' => function ($q) {
                $q->orderBy('occurred_at', 'asc');
            }
        ])->findOrFail($id);

        if ($attempt->application->jobPosting->company_id !== $companyId) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $session = $attempt->proctoringSession;
        $events = $session ? $session->events : collect([]);

        return response()->json([
            'attempt' => $attempt,
            'session' => $session,
            'events' => $events,
        ]);
    }

    /**
     * Force submit a candidate's attempt
     */
    public function forceSubmit(Request $request, $id)
    {
        $companyId = $this->getCompanyId($request);

        $attempt = CandidateAttempt::with(['application.jobPosting'])->findOrFail($id);

        if ($attempt->application->jobPosting->company_id !== $companyId) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if ($attempt->status !== 'in_progress') {
            return response()->json(['error' => 'Attempt is not in progress.'], 400);
        }

        try {
            $submittedAttempt = $this->assessmentService->submitAttempt($attempt, []);
            return response()->json($submittedAttempt);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 400);
        }
    }

    /**
     * Toggle flag on a candidate's attempt
     */
    public function flag(Request $request, $id)
    {
        $companyId = $this->getCompanyId($request);

        $attempt = CandidateAttempt::with(['application.jobPosting'])->findOrFail($id);

        if ($attempt->application->jobPosting->company_id !== $companyId) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $metadata = $attempt->grading_metadata ?? [];
        $metadata['is_flagged'] = !($metadata['is_flagged'] ?? false);

        $attempt->update(['grading_metadata' => $metadata]);

        return response()->json(['is_flagged' => $metadata['is_flagged']]);
    }
    /**
     * Serve a private proctoring file (snapshot/video) to an authorized employer.
     */
    public function serveFile(Request $request, $eventId)
    {
        try {
            $companyId = $this->getCompanyId($request);

            $event = ProctoringEvent::with([
                'session.attempt.application.jobPosting'
            ])->findOrFail($eventId);

            $jobPosting = $event->session?->attempt?->application?->jobPosting;
            if (!$jobPosting || $jobPosting->company_id !== $companyId) {
                return response()->json(['error' => 'Unauthorized'], 403);
            }

            $path = $event->file_path;
            $disk = $event->session->storage_disk ?? config('filesystems.default');

            if (!Storage::disk($disk)->exists($path)) {
                return response()->json(['error' => 'File not found'], 404);
            }

            $mimeType = Storage::disk($disk)->mimeType($path);
            $fileContent = Storage::disk($disk)->get($path);

            return response($fileContent, 200)->header('Content-Type', $mimeType);
        } catch (\Exception $e) {
            \Log::error('Proctoring Review served file  : ' . $e->getMessage());
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }
}
