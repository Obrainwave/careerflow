<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        try {
            $query = User::whereIn('account', [5, 9]);

            if ($request->filled('q')) {
                $q = $request->q;
                $query->where(function($qBuilder) use ($q) {
                    $qBuilder->where('name', 'ilike', "%{$q}%")
                             ->orWhere('email', 'ilike', "%{$q}%");
                });
            }

            return response()->json(
                $query->orderByDesc('created_at')
                      ->paginate($request->input('per_page', 15))
            );
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch admins', 'details' => $e->getMessage()], 500);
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
                'account'  => 'required|integer|in:5,9',
                'password' => 'required|string|min:8',
            ]);

            $user = new User();
            $user->name = $validated['name'];
            $user->email = $validated['email'];
            $user->account = $validated['account'];
            $user->password = Hash::make($validated['password']);
            // Admins created by superadmin don't necessarily need email verification, but we can leave it null.
            $user->save();

            return response()->json([
                'message' => 'Admin created successfully',
                'user'    => $user
            ], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to create admin', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, User $admin)
    {
        try {
            // Ensure we are updating an admin
            if (!in_array($admin->account, [5, 9])) {
                return response()->json(['error' => 'User is not an admin'], 403);
            }

            $validated = $request->validate([
                'name'     => 'required|string|max:255',
                'email'    => ['required', 'email', Rule::unique('users')->ignore($admin->id)],
                'account'  => 'required|integer|in:5,9',
                'password' => 'nullable|string|min:8',
            ]);

            $admin->name = $validated['name'];
            $admin->email = $validated['email'];
            $admin->account = $validated['account'];

            if (!empty($validated['password'])) {
                $admin->password = Hash::make($validated['password']);
            }

            $admin->save();

            return response()->json([
                'message' => 'Admin updated successfully',
                'user'    => $admin
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update admin', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(User $admin)
    {
        try {
            if (!in_array($admin->account, [5, 9])) {
                return response()->json(['error' => 'User is not an admin'], 403);
            }

            // Prevent deleting self
            if (auth()->id() === $admin->id) {
                return response()->json(['error' => 'You cannot delete your own account.'], 403);
            }

            $admin->delete();

            return response()->json(['message' => 'Admin deleted successfully'], 204);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete admin', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Toggle verification status
     */
    public function toggleVerification(User $admin)
    {
        try {
            if (!in_array($admin->account, [5, 9])) {
                return response()->json(['error' => 'User is not an admin'], 403);
            }

            if ($admin->email_verified_at) {
                $admin->email_verified_at = null;
            } else {
                /** @var \Illuminate\Support\Carbon $now */
                $now = now();
                $admin->email_verified_at = $now;
            }
            
            $admin->save();

            return response()->json([
                'message' => $admin->email_verified_at ? 'Admin verified' : 'Admin unverified',
                'user'    => $admin
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to toggle verification', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Toggle suspension status
     */
    public function toggleSuspension(User $admin)
    {
        try {
            if (!in_array($admin->account, [5, 9])) {
                return response()->json(['error' => 'User is not an admin'], 403);
            }

            // Prevent suspending self
            if (auth()->id() === $admin->id) {
                return response()->json(['error' => 'You cannot suspend your own account.'], 403);
            }

            if ($admin->suspended_at) {
                $admin->suspended_at = null;
            } else {
                /** @var \Illuminate\Support\Carbon $now */
                $now = now();
                $admin->suspended_at = $now;
            }
            
            $admin->save();

            return response()->json([
                'message' => $admin->suspended_at ? 'Admin suspended' : 'Admin unsuspended',
                'user'    => $admin
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to toggle suspension', 'details' => $e->getMessage()], 500);
        }
    }
}
