<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = User::query();

        if ($request->has('q')) {
            $q = $request->q;
            $query->where(function($query) use ($q) {
                $query->where('name', 'like', "%$q%")
                      ->orWhere('email', 'like', "%$q%");
            });
        }

        if ($request->has('role')) {
            $role = $request->role;
            if ($role === 'admin') {
                $query->whereIn('account', [5, 9]);
            } elseif ($role === 'company') {
                $query->where('account', 2);
            } elseif ($role === 'user') {
                $query->where('account', 1);
            }
        }

        $users = $query->latest()->paginate($request->per_page ?? 15);

        return response()->json($users);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, User $user)
    {
        $data = $request->validate([
            'name'     => 'required|string|max:255',
            'email'    => ['required', 'email', Rule::unique('users')->ignore($user->id)],
            'account'  => 'required|integer|in:1,2,5,9',
            'password' => 'nullable|string|min:8|confirmed',
        ]);

        $user->name = $data['name'];
        $user->email = $data['email'];
        $user->account = $data['account'];

        if (!empty($data['password'])) {
            $user->password = Hash::make($data['password']);
        }

        $user->save();

        return response()->json([
            'message' => 'User updated successfully',
            'user'    => $user
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(User $user)
    {
        // Prevent deleting self
        if (auth()->id() === $user->id) {
            return response()->json(['error' => 'You cannot delete your own account.'], 403);
        }

        $user->delete();

        return response()->json(['message' => 'User deleted successfully']);
    }

    /**
     * Toggle verification status
     */
    public function toggleVerification(User $user)
    {
        if ($user->email_verified_at) {
            $user->email_verified_at = null;
        } else {
            /** @var \Illuminate\Support\Carbon $now */
            $now = now();
            $user->email_verified_at = $now;
        }
        
        $user->save();

        return response()->json([
            'message' => $user->email_verified_at ? 'User verified' : 'User unverified',
            'user'    => $user
        ]);
    }

    /**
     * Toggle suspension status
     */
    public function toggleSuspension(User $user)
    {
        // Prevent suspending self
        if (auth()->id() === $user->id) {
            return response()->json(['error' => 'You cannot suspend your own account.'], 403);
        }

        if ($user->suspended_at) {
            $user->suspended_at = null;
        } else {
            /** @var \Illuminate\Support\Carbon $now */
            $now = now();
            $user->suspended_at = $now;
        }
        
        $user->save();

        return response()->json([
            'message' => $user->suspended_at ? 'User suspended' : 'User unsuspended',
            'user'    => $user
        ]);
    }
}
