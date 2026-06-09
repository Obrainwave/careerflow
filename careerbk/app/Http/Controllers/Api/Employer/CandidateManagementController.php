<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Candidate;
use App\Models\User;
use App\Models\JobPosting;
use App\Models\JobApplication;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use App\Services\BrevoService;
use Illuminate\Support\Facades\Log;

class CandidateManagementController extends Controller
{
    /**
     * Get a unified list of unique candidates.
     * Includes candidates created by this employer AND candidates who applied to their jobs.
     */
    public function index(Request $request)
    {
        $companyId = $request->user()->company->id;
        $jobIds = JobPosting::where('company_id', $companyId)->pluck('id');

        // Fetch candidates
        $candidates = Candidate::with(['user', 'user.applications' => function($q) use ($jobIds) {
            $q->whereIn('job_posting_id', $jobIds)->with('jobPosting');
        }])
        ->where('company_id', $companyId)
        ->orWhereHas('user.applications', function($q) use ($jobIds) {
            $q->whereIn('job_posting_id', $jobIds);
        })
        ->get()
        ->map(function ($candidate) {
            $latestApp = $candidate->user->applications->sortByDesc('created_at')->first();
            return [
                'id' => $candidate->id,
                'user' => $candidate->user,
                'latest_application' => $latestApp,
                'applications_count' => $candidate->user->applications->count(),
                'is_employer_created' => $candidate->company_id === request()->user()->company->id,
                'created_at' => $candidate->created_at,
            ];
        });

        // Filter search if provided
        if ($request->has('search') && !empty($request->search)) {
            $search = strtolower($request->search);
            $candidates = $candidates->filter(function($c) use ($search) {
                $name = strtolower($c['user']->name ?? '');
                $email = strtolower($c['user']->email ?? '');
                return str_contains($name, $search) || str_contains($email, $search);
            });
        }

        return response()->json([
            'data' => $candidates->values()
        ]);
    }

    /**
     * Manually add a new candidate
     */
    public function store(Request $request, BrevoService $brevo)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email',
            'phone' => 'nullable|string|max:30',
            'password' => 'required|string|min:8',
            'job_id' => 'required|exists:job_postings,id',
        ]);

        $companyId = $request->user()->company->id;

        // Ensure job belongs to employer
        $job = JobPosting::where('id', $data['job_id'])->where('company_id', $companyId)->firstOrFail();

        DB::beginTransaction();
        try {
            // Check if user exists
            $user = User::where('email', $data['email'])->first();
            $isNewUser = false;

            if (!$user) {
                $isNewUser = true;
                $user = User::create([
                    'name' => $data['name'],
                    'email' => $data['email'],
                    'password' => Hash::make($data['password']),
                    'phone' => $data['phone'] ?? null,
                    'account' => 1, // candidate
                    'email_verified_at' => now(), // Auto verify since employer created
                ]);

                Candidate::create([
                    'user_id' => $user->id,
                    'company_id' => $companyId,
                ]);
            } else {
                // If user exists but is not a candidate
                if ($user->account !== 1) {
                    throw new \Exception("A user with this email exists but is not a candidate.");
                }
                
                // Make sure they have a candidate record
                if (!$user->candidate) {
                    Candidate::create([
                        'user_id' => $user->id,
                        'company_id' => null,
                    ]);
                }
            }

            // Create Application if not already applied
            $existingApp = JobApplication::where('user_id', $user->id)
                ->where('job_posting_id', $job->id)
                ->first();

            if (!$existingApp) {
                JobApplication::create([
                    'user_id' => $user->id,
                    'job_posting_id' => $job->id,
                    'source' => 'employer_created',
                    'pipeline_stage_id' => 'applied', // Uses string for now based on your frontend STAGES
                ]);
            }

            DB::commit();

            // Send Email
            if ($isNewUser) {
                try {
                    $htmlContent = view('emails.employer-candidate-created', [
                        'user' => $user,
                        'password' => $data['password'],
                        'job' => $job,
                        'company' => $request->user()->company
                    ])->render();
                    $brevo->sendEmail($user->email, $user->name, 'You have been added to a job pipeline', $htmlContent);
                } catch (\Exception $e) {
                    Log::error("Failed to send candidate creation email: " . $e->getMessage());
                }
            }

            return response()->json(['message' => 'Candidate added successfully']);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Add candidate error: ' . $e->getMessage());
            return response()->json(['error' => $e->getMessage()], 400);
        }
    }

    /**
     * Import Candidates from CSV
     */
    public function import(Request $request, BrevoService $brevo)
    {
        $request->validate([
            'job_id' => 'required|exists:job_postings,id',
            'candidates' => 'required|array|min:1',
            'candidates.*.name' => 'required|string',
            'candidates.*.email' => 'required|email',
            'candidates.*.phone' => 'nullable|string',
            'candidates.*.password' => 'nullable|string'
        ]);

        $companyId = $request->user()->company->id;
        $jobId = $request->job_id;

        // Ensure job belongs to company
        $jobPosting = \App\Models\JobPosting::where('id', $jobId)->where('company_id', $companyId)->first();
        if (!$jobPosting) {
            return response()->json(['error' => 'Job not found or access denied.'], 403);
        }

        // Dispatch the job passing the raw candidates array
        \App\Jobs\ImportCandidatesJob::dispatch($request->candidates, $companyId, $jobId);

        return response()->json([
            'message' => 'Your candidates are being imported in the background. They will appear here shortly as they are processed.'
        ]);
    }

    /**
     * Export Employer-Sourced Candidates to CSV
     */
    public function export(Request $request)
    {
        $companyId = $request->user()->company->id;
        
        $candidates = Candidate::with('user')
            ->where('company_id', $companyId)
            ->get();

        $headers = [
            "Content-type" => "text/csv",
            "Content-Disposition" => "attachment; filename=sourced_candidates.csv",
            "Pragma" => "no-cache",
            "Cache-Control" => "must-revalidate, post-check=0, pre-check=0",
            "Expires" => "0"
        ];

        $columns = ['Name', 'Email', 'Phone', 'Created At'];

        $callback = function() use ($candidates, $columns) {
            $file = fopen('php://output', 'w');
            fputcsv($file, $columns);

            foreach ($candidates as $candidate) {
                fputcsv($file, [
                    $candidate->user->name,
                    $candidate->user->email,
                    $candidate->user->phone,
                    $candidate->created_at->format('Y-m-d H:i:s'),
                ]);
            }

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    /**
     * Download CSV Template
     */
    public function downloadTemplate()
    {
        $headers = [
            "Content-type" => "text/csv",
            "Content-Disposition" => "attachment; filename=candidate_import_template.csv",
            "Pragma" => "no-cache",
            "Cache-Control" => "must-revalidate, post-check=0, pre-check=0",
            "Expires" => "0"
        ];

        $columns = ['Name', 'Email', 'Phone', 'Password'];

        $callback = function() use ($columns) {
            $file = fopen('php://output', 'w');
            fputcsv($file, $columns);
            fputcsv($file, ['John Doe', 'john.doe@example.com', '+1234567890', 'TempPass123!']);
            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    /**
     * Delete an employer-sourced candidate.
     */
    public function destroy(Request $request, $id)
    {
        $companyId = $request->user()->company->id;
        $candidate = Candidate::findOrFail($id);

        if ($candidate->company_id !== $companyId) {
            return response()->json(['error' => 'You do not have permission to delete this candidate.'], 403);
        }

        DB::beginTransaction();
        try {
            // Get the user
            $user = clone $candidate->user;
            $userId = $candidate->user_id;

            // Delete the candidate record
            $candidate->delete();

            if ($user) {
                // Delete user avatar if exists
                if ($user->avatar) {
                    \Illuminate\Support\Facades\Storage::disk('public')->delete($user->avatar);
                }

                // Delete the resumes PDF from storage
                $resumes = \App\Models\Resume::where('user_id', $user->id)->get();
                foreach ($resumes as $resume) {
                    if ($resume->pdf_path) {
                        \Illuminate\Support\Facades\Storage::disk('public')->delete($resume->pdf_path);
                    }
                }

                // Delete the user record (this will cascade to job applications, etc.)
                $user->delete();
            }

            DB::commit();
            return response()->json(['message' => 'Candidate deleted successfully.']);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Delete candidate error: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete candidate.'], 500);
        }
    }
}
