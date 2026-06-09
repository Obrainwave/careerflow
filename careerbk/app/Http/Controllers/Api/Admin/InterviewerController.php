<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class InterviewerController extends Controller
{
    /**
     * Display a listing of interviewers.
     */
    public function index(Request $request)
    {
        try {
            $query = User::with('companyInterviewers')->where('account', 3);

            if ($request->filled('q')) {
                $q = $request->q;
                $query->where(function($qBuilder) use ($q) {
                    $qBuilder->where('name', 'like', "%{$q}%")
                             ->orWhere('email', 'like', "%{$q}%");
                });
            }

            return response()->json(
                $query->orderByDesc('created_at')
                      ->paginate($request->input('per_page', 15))
            );
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch interviewers', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Update the specified interviewer.
     */
    public function update(Request $request, User $interviewer)
    {
        try {
            if ($interviewer->account !== 3) {
                return response()->json(['error' => 'User is not an interviewer'], 403);
            }

            $validated = $request->validate([
                'name'     => 'required|string|max:255',
                'email'    => ['required', 'email', Rule::unique('users')->ignore($interviewer->id)],
                'password' => 'nullable|string|min:8',
            ]);

            $interviewer->name = $validated['name'];
            $interviewer->email = $validated['email'];

            if (!empty($validated['password'])) {
                $interviewer->password = Hash::make($validated['password']);
            }

            $interviewer->save();

            return response()->json([
                'message' => 'Interviewer updated successfully',
                'user'    => $interviewer
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update interviewer', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Remove the specified interviewer from storage.
     */
    public function destroy(User $interviewer)
    {
        try {
            if ($interviewer->account !== 3) {
                return response()->json(['error' => 'User is not an interviewer'], 403);
            }

            $interviewer->delete();

            return response()->json(['message' => 'Interviewer deleted successfully'], 204);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete interviewer', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Toggle verification status
     */
    public function toggleVerification(User $interviewer)
    {
        try {
            if ($interviewer->account !== 3) {
                return response()->json(['error' => 'User is not an interviewer'], 403);
            }

            if ($interviewer->email_verified_at) {
                $interviewer->email_verified_at = null;
            } else {
                $interviewer->email_verified_at = now();
            }
            
            $interviewer->save();

            return response()->json([
                'message' => $interviewer->email_verified_at ? 'Interviewer verified' : 'Interviewer unverified',
                'user'    => $interviewer
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to toggle verification', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Toggle suspension status
     */
    public function toggleSuspension(User $interviewer)
    {
        try {
            if ($interviewer->account !== 3) {
                return response()->json(['error' => 'User is not an interviewer'], 403);
            }

            if ($interviewer->suspended_at) {
                $interviewer->suspended_at = null;
            } else {
                $interviewer->suspended_at = now();
            }
            
            $interviewer->save();

            return response()->json([
                'message' => $interviewer->suspended_at ? 'Interviewer suspended' : 'Interviewer unsuspended',
                'user'    => $interviewer
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to toggle suspension', 'details' => $e->getMessage()], 500);
        }
    }
}
