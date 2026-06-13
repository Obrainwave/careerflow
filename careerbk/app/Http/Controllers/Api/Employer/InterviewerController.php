<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class InterviewerController extends Controller
{
    /**
     * List all interviewers for the employer's company.
     */
    public function index(Request $request)
    {
        try {
            $company = $request->user()->company;
            if (! $company) {
                return response()->json(['message' => 'No company found.'], 404);
            }

            $interviewers = User::with('assignedJobs')
                ->where('account', 3)
                ->whereHas('companyInterviewers', function ($query) use ($company) {
                    $query->where('company_id', $company->id);
                })
                ->get();

            return response()->json($interviewers);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to fetch interviewers.', 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * Create a new interviewer.
     */
    public function store(Request $request)
    {
        try {
            $company = $request->user()->company;
            if (! $company) {
                return response()->json(['message' => 'No company found.'], 404);
            }

            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'email' => 'required|email|unique:users,email',
                'password' => 'required|string|min:8',
                'job_ids' => 'sometimes|array',
                'job_ids.*' => 'exists:job_postings,id',
            ]);

            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']), // Will be hashed by model cast
                'account' => 3, // Interviewer role
            ]);

            $company->interviewers()->attach($user->id);

            if ($request->has('job_ids')) {
                // Verify jobs belong to company
                $validJobIds = \App\Models\JobPosting::whereIn('id', $request->job_ids)
                    ->where('company_id', $company->id)
                    ->pluck('id');
                $user->assignedJobs()->sync($validJobIds);
            }

            try {
                Mail::to($user->email)->send(new \App\Mail\InterviewerInvited($user, $company, $validated['password']));
            } catch (\Exception $e) {
                // Log email failure but don't fail the interviewer creation
                \Illuminate\Support\Facades\Log::error("Failed to send interviewer invite email to {$user->email}: " . $e->getMessage());
            }

            $user->load('assignedJobs');
            return response()->json($user, 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
             return response()->json([
                'error'  => $e->validator->errors()->first(),
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to create interviewer.', 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * Update interviewer details.
     */
    public function update(Request $request, $id)
    {
        try {
            $company = $request->user()->company;
            
            $interviewer = User::where('account', 3)
                ->whereHas('companyInterviewers', function ($query) use ($company) {
                    $query->where('company_id', $company->id);
                })
                ->findOrFail($id);

            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'email' => 'required|email|unique:users,email,'.$interviewer->id,
                'password' => 'nullable|string|min:8',
                'job_ids' => 'sometimes|array',
                'job_ids.*' => 'exists:job_postings,id',
            ]);

            $interviewer->name = $validated['name'];
            $interviewer->email = $validated['email'];
            
            if (!empty($validated['password'])) {
                $interviewer->password = Hash::make($validated['password']);
            }
            $interviewer->save();

            if ($request->has('job_ids')) {
                // Verify jobs belong to company
                $validJobIds = \App\Models\JobPosting::whereIn('id', $request->job_ids)
                    ->where('company_id', $company->id)
                    ->pluck('id');
                $interviewer->assignedJobs()->sync($validJobIds);
            }

            $interviewer->load('assignedJobs');
            return response()->json($interviewer);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['message' => $e->getMessage(), 'errors' => $e->errors()], 422);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to update interviewer.', 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * Reset interviewer password.
     */
    public function updatePassword(Request $request, $id)
    {
        try {
            $company = $request->user()->company;
            
            $interviewer = User::where('account', 3)
                ->whereHas('companyInterviewers', function ($query) use ($company) {
                    $query->where('company_id', $company->id);
                })
                ->findOrFail($id);

            $validated = $request->validate([
                'password' => 'required|string|min:8',
            ]);

            $interviewer->update([
                'password' => Hash::make($validated['password']),
            ]);

            return response()->json(['message' => 'Password reset successfully.']);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['message' => $e->getMessage(), 'errors' => $e->errors()], 422);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to reset password.', 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * Remove an interviewer.
     */
    public function destroy(Request $request, $id)
    {
        try {
            $company = $request->user()->company;
            
            $interviewer = User::where('account', 3)
                ->whereHas('companyInterviewers', function ($query) use ($company) {
                    $query->where('company_id', $company->id);
                })
                ->findOrFail($id);

            // Remove from company pivot and delete user
            $company->interviewers()->detach($interviewer->id);
            $interviewer->delete();

            return response()->json(null, 204);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to delete interviewer.', 'error' => $e->getMessage()], 500);
        }
    }
}
