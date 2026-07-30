<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class EmployerReportController extends Controller
{
    /**
     * Unsubscribe a company from future candidate reports.
     */
    public function unsubscribe(string $token)
    {
        try {
            $company = Company::where('employer_claim_token', $token)->firstOrFail();
            $company->update(['employer_report_unsubscribed_at' => now()]);
            return response()->json(['message' => 'You have been unsubscribed from candidate reports.']);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Invalid or expired link.'], 404);
        }
    }

    /**
     * Get pre-fill information for the claim form.
     */
    public function claimInfo(string $token)
    {
        try {
            $company = Company::where('employer_claim_token', $token)
                ->where('employer_claim_token_expires_at', '>', now())
                ->with('user')
                ->firstOrFail();

            return response()->json([
                'company_name' => $company->name,
                'email' => $company->contact_email ?? $company->user?->email,
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'This link has expired or is invalid.'], 410);
        }
    }

    /**
     * Complete the claim process, set password, and optionally update email.
     */
    public function completeClaim(Request $request, string $token)
    {
        try {
            $validated = $request->validate([
                'password' => 'required|string|min:8|confirmed',
                'email' => 'nullable|email|max:255',
            ]);

            $company = Company::where('employer_claim_token', $token)
                ->where('employer_claim_token_expires_at', '>', now())
                ->with('user')
                ->firstOrFail();

            $user = $company->user;

            if (!$user) {
                return response()->json(['error' => 'No user account linked to this company.'], 404);
            }

            $user->password = Hash::make($validated['password']);

            if (!empty($validated['email']) && $validated['email'] !== $user->email) {
                // Check uniqueness for email
                if (\App\Models\User::where('email', $validated['email'])->where('id', '!=', $user->id)->exists()) {
                    throw ValidationException::withMessages(['email' => ['The email has already been taken.']]);
                }
                $user->email = $validated['email'];
                $company->contact_email = $validated['email'];
                $company->save();
            }
            
            // Activate account explicitly if needed (mark email as verified)
            if (is_null($user->email_verified_at)) {
                $user->email_verified_at = \Illuminate\Support\Carbon::now();
            }
            $user->save();

            // Clear the claim token
            $company->update([
                'employer_claim_token' => null,
                'employer_claim_token_expires_at' => null,
            ]);

            // Issue Sanctum token
            $authToken = $user->createToken('employer-claim')->plainTextToken;

            // Generate user data response
            $userData = [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'avatar' => $user->avatar,
                'account' => $user->account,
                'admin' => $user->admin,
                'role' => $user->roleName(),
                'email_verified' => $user->email_verified_at !== null,
                'currency' => $user->settings->currency ?? 'USD',
                'company_slug' => clone $company->slug,
            ];

            return response()->json([
                'token' => $authToken,
                'user' => $userData,
                'message' => 'Account activated successfully.',
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'This link has expired or is invalid.'], 410);
        }
    }
}
