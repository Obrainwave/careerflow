<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class EmployerController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        try {
            $baseQuery = User::where('account', 2);

            $total = (clone $baseQuery)->count();
            $verified = (clone $baseQuery)->whereNotNull('email_verified_at')->count();
            $notVerified = (clone $baseQuery)->whereNull('email_verified_at')->count();
            $withJobs = (clone $baseQuery)->whereHas('company.jobPostings')->count();

            $query = clone $baseQuery;

            if ($request->filled('q')) {
                $q = $request->q;
                $query->where(function($qBuilder) use ($q) {
                    $qBuilder->where('name', 'ilike', "%{$q}%")
                             ->orWhere('email', 'ilike', "%{$q}%")
                             ->orWhereHas('company', function($cQ) use ($q) {
                                 $cQ->where('name', 'ilike', "%{$q}%");
                             });
                });
            }

            $query->with(['company' => function($q) {
                $q->withCount('jobPostings as total_jobs_count')
                  ->withCount(['jobPostings as active_jobs_count' => function($j) {
                      $j->where('status', 'approved')->where('is_active', true);
                  }])
                  ->withMax('jobPostings as last_date_posted', 'created_at');
            }, 'settings']);

            $paginated = $query->orderByDesc('created_at')
                               ->paginate($request->input('per_page', 15))
                               ->toArray();

            $paginated['stats'] = [
                'total' => $total,
                'verified' => $verified,
                'not_verified' => $notVerified,
                'with_jobs' => $withJobs,
            ];

            return response()->json($paginated);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch employers', 'details' => $e->getMessage()], 500);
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
            $user->account = 2; // Employer
            $user->password = Hash::make($validated['password']);
            $user->save();

            return response()->json([
                'message' => 'Employer created successfully',
                'user'    => $user
            ], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to create employer', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, User $employer)
    {
        try {
            // Ensure we are updating an employer
            if ($employer->account !== 2) {
                return response()->json(['error' => 'User is not an employer'], 403);
            }

            $validated = $request->validate([
                'name'     => 'required|string|max:255',
                'email'    => ['required', 'email', Rule::unique('users')->ignore($employer->id)],
                'password' => 'nullable|string|min:8',
            ]);

            $employer->name = $validated['name'];
            $employer->email = $validated['email'];

            if (!empty($validated['password'])) {
                $employer->password = Hash::make($validated['password']);
            }

            $employer->save();

            return response()->json([
                'message' => 'Employer updated successfully',
                'user'    => $employer
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update employer', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(User $employer)
    {
        try {
            if ($employer->account !== 2) {
                return response()->json(['error' => 'User is not an employer'], 403);
            }

            $employer->delete();

            return response()->json(['message' => 'Employer deleted successfully'], 204);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete employer', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Toggle verification status
     */
    public function toggleVerification(User $employer)
    {
        try {
            if ($employer->account !== 2) {
                return response()->json(['error' => 'User is not an employer'], 403);
            }

            if ($employer->email_verified_at) {
                $employer->email_verified_at = null;
            } else {
                /** @var \Illuminate\Support\Carbon $now */
                $now = now();
                $employer->email_verified_at = $now;
            }
            
            $employer->save();

            return response()->json([
                'message' => $employer->email_verified_at ? 'Employer verified' : 'Employer unverified',
                'user'    => $employer
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to toggle verification', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Toggle suspension status
     */
    public function toggleSuspension(User $employer)
    {
        try {
            if ($employer->account !== 2) {
                return response()->json(['error' => 'User is not an employer'], 403);
            }

            if ($employer->suspended_at) {
                $employer->suspended_at = null;
            } else {
                /** @var \Illuminate\Support\Carbon $now */
                $now = now();
                $employer->suspended_at = $now;
            }
            
            $employer->save();

            return response()->json([
                'message' => $employer->suspended_at ? 'Employer suspended' : 'Employer unsuspended',
                'user'    => $employer
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to toggle suspension', 'details' => $e->getMessage()], 500);
        }
    }
}
