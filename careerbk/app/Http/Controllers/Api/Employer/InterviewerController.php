<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\BrevoService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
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

            $interviewers = User::where('account', 3)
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
    public function store(Request $request, BrevoService $brevoService)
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
            ]);

            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']), // Will be hashed by model cast
                'account' => 3, // Interviewer role
            ]);

            $company->interviewers()->attach($user->id);

            // Send Brevo email to interviewer with their credentials
            $subject = "Welcome to Careerflow! You have been invited as an Interviewer";
            $htmlContent = view('emails.interviewer-invited', [
                'user' => $user,
                'company' => $company,
                'password' => $validated['password'],
            ])->render();

            try {
                $brevoService->sendEmail($user->email, $user->name, $subject, $htmlContent);
                // Also add them as a contact
                $brevoService->addContact($user->email, ['FIRSTNAME' => $user->name]);
            } catch (\Exception $e) {
                // Log email failure but don't fail the interviewer creation
                \Illuminate\Support\Facades\Log::error("Failed to send interviewer invite email to {$user->email}: " . $e->getMessage());
            }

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
     * Reset interviewer password.
     */
    public function updatePassword(Request $request, $id, BrevoService $brevoService)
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
