<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CandidateController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        try {
            $baseQuery = User::where('account', 1);

            $total = (clone $baseQuery)->count();
            $verified = (clone $baseQuery)->whereNotNull('email_verified_at')->count();
            $notVerified = (clone $baseQuery)->whereNull('email_verified_at')->count();
            $withApplications = (clone $baseQuery)->has('applications')->count();

            $query = clone $baseQuery;

            if ($request->filled('q')) {
                $q = $request->q;
                $query->where(function($qBuilder) use ($q) {
                    $qBuilder->where('name', 'ilike', "%{$q}%")
                             ->orWhere('email', 'ilike', "%{$q}%");
                });
            }
            
            $query->with(['settings'])
                  ->withCount('applications as total_applications_count')
                  ->withCount(['applications as active_applications_count' => function($j) {
                      $j->where(function($q) {
                          $q->whereDoesntHave('stage')
                            ->orWhereHas('stage', function($sq) {
                                $sq->whereNotIn('type', ['rejected', 'hired', 'withdrawn']);
                            });
                      });
                  }])
                  ->withMax('applications as last_applied_date', 'created_at');

            $paginated = $query->orderByDesc('created_at')
                               ->paginate($request->input('per_page', 15))
                               ->toArray();

            $paginated['stats'] = [
                'total' => $total,
                'verified' => $verified,
                'not_verified' => $notVerified,
                'with_applications' => $withApplications,
            ];

            return response()->json($paginated);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch candidates', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name'     => 'required|string|max:255',
                'email'    => ['required', 'email', Rule::unique('users')],
                'password' => 'required|string|min:8',
            ]);

            $user = new User();
            $user->name = $validated['name'];
            $user->email = $validated['email'];
            $user->account = 1; // Candidate
            $user->password = Hash::make($validated['password']);
            $user->save();

            return response()->json([
                'message' => 'Candidate created successfully',
                'user'    => $user
            ], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to create candidate', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, User $candidate)
    {
        try {
            // Ensure we are updating a candidate
            if ($candidate->account !== 1) {
                return response()->json(['error' => 'User is not a candidate'], 403);
            }

            $validated = $request->validate([
                'name'     => 'required|string|max:255',
                'email'    => ['required', 'email', Rule::unique('users')->ignore($candidate->id)],
                'password' => 'nullable|string|min:8',
            ]);

            $candidate->name = $validated['name'];
            $candidate->email = $validated['email'];

            if (!empty($validated['password'])) {
                $candidate->password = Hash::make($validated['password']);
            }

            $candidate->save();

            return response()->json([
                'message' => 'Candidate updated successfully',
                'user'    => $candidate
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update candidate', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(User $candidate)
    {
        try {
            if ($candidate->account !== 1) {
                return response()->json(['error' => 'User is not a candidate'], 403);
            }

            $candidate->delete();

            return response()->json(['message' => 'Candidate deleted successfully'], 204);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete candidate', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Toggle verification status
     */
    public function toggleVerification(User $candidate)
    {
        try {
            if ($candidate->account !== 1) {
                return response()->json(['error' => 'User is not a candidate'], 403);
            }

            if ($candidate->email_verified_at) {
                $candidate->email_verified_at = null;
            } else {
                /** @var \Illuminate\Support\Carbon $now */
                $now = now();
                $candidate->email_verified_at = $now;
            }
            
            $candidate->save();

            return response()->json([
                'message' => $candidate->email_verified_at ? 'Candidate verified' : 'Candidate unverified',
                'user'    => $candidate
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to toggle verification', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Toggle suspension status
     */
    public function toggleSuspension(User $candidate)
    {
        try {
            if ($candidate->account !== 1) {
                return response()->json(['error' => 'User is not a candidate'], 403);
            }

            if ($candidate->suspended_at) {
                $candidate->suspended_at = null;
            } else {
                /** @var \Illuminate\Support\Carbon $now */
                $now = now();
                $candidate->suspended_at = $now;
            }
            
            $candidate->save();

            return response()->json([
                'message' => $candidate->suspended_at ? 'Candidate suspended' : 'Candidate unsuspended',
                'user'    => $candidate
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to toggle suspension', 'details' => $e->getMessage()], 500);
        }
    }
}
