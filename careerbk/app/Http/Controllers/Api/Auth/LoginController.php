<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class LoginController extends Controller
{
    /**
     * POST /api/auth/login
     *
     * Authenticates Admin (account 5|9) and Company (account 2) users.
     * Returns a Sanctum token with role-specific abilities.
     */
    public function __invoke(Request $request)
    {
        // Log::info("Login request: " . json_encode($request->all()));
        try {
            $credentials = $request->validate([
                'email'    => 'required|email',
                'password' => 'required|string|min:8',
            ]);

            $user = User::where('email', $credentials['email'])->first();

            if (!$user || !Hash::check($credentials['password'], $user->password)) {
                throw ValidationException::withMessages([
                    'email' => ['The provided credentials are incorrect.'],
                ]);
            }

            // Check if suspended
            if ($user->suspended_at) {
                return response()->json([
                    'error' => 'Your account has been suspended. Please contact support.',
                ], 403);
            }

            // Check email verification (Except for Admins)
            if (!$user->isAdmin() && !$user->email_verified_at) {
                return response()->json([
                    'error' => 'Your email address is not verified.',
                    'requires_verification' => true,
                    'email' => $user->email
                ], 403);
            }

            // Revoke previous tokens for this device (optional: keep concurrent sessions)
            $user->tokens()->where('name', 'auth-token')->delete();

            // Issue token with role-specific abilities
            $abilities = ['read', 'write', $user->roleName()];
            if ($user->isAdmin()) {
                $abilities[] = 'admin';
                $abilities[] = 'company'; // Admins can do everything
            }

            $token = $user->createToken('auth-token', $abilities)->plainTextToken;

            // Log::info("User {$user->email} ({$user->roleName()}) logged in.");

            return response()->json([
                'token' => $token,
                'user'  => [
                    'id'       => $user->id,
                    'name'     => $user->name,
                    'email'    => $user->email,
                    'role'     => $user->roleName(),
                    'avatar'   => $user->avatar,
                    'phone'    => $user->phone,
                    'website'  => $user->website,
                    'location' => $user->location,
                ],
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Login failed: ' . $e->getMessage());
            return response()->json(['error' => 'Login failed. Please try again.'], 500);
        }
    }
}
