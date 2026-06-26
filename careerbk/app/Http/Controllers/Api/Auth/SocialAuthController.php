<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\ConversionLog;
use App\Services\GeoLocationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;

class SocialAuthController extends Controller
{
    /**
     * Redirect to the provider's OAuth page.
     *
     * GET /api/auth/social/redirect/{provider}
     */
    public function redirect(string $provider)
    {
        if (!in_array($provider, ['google', 'github'])) {
            return response()->json(['error' => 'Invalid social provider.'], 400);
        }

        try {
            /** @var \Laravel\Socialite\Two\AbstractProvider $driver */
            $driver = Socialite::driver($provider);
            $url = $driver->stateless()->redirect()->getTargetUrl();
            return response()->json(['url' => $url]);
        } catch (\Exception $e) {
            Log::error("Failed to generate redirect URL for {$provider}: " . $e->getMessage());
            return response()->json(['error' => 'Could not initiate social login.'], 500);
        }
    }

    /**
     * Handle the provider's callback.
     *
     * GET /api/auth/social/callback/{provider}
     */
    public function callback(string $provider, Request $request)
    {
        if (!in_array($provider, ['google', 'github'])) {
            return response()->json(['error' => 'Invalid social provider.'], 400);
        }

        try {
            /** @var \Laravel\Socialite\Two\AbstractProvider $driver */
            $driver = Socialite::driver($provider);
            $socialUser = $driver->stateless()->user();
        } catch (\Exception $e) {
            Log::error("Social login callback failed for {$provider}: " . $e->getMessage());
            return response()->json(['error' => 'Social authentication failed. Please try again.'], 400);
        }

        $email = $socialUser->getEmail();
        if (empty($email)) {
            return response()->json(['error' => 'Unable to retrieve email from social account.'], 400);
        }

        $user = User::where('email', $email)->first();
        $idField = $provider === 'google' ? 'google_id' : 'github_id';

        if ($user) {
            // Check if suspended
            if ($user->suspended_at) {
                return response()->json(['error' => 'Your account has been suspended. Please contact support.'], 403);
            }

            // Update social ID if not set
            if (empty($user->$idField)) {
                $user->$idField = $socialUser->getId();
                $user->save();
            }
        } else {
            // New user registration (Only Candidates/Job Seekers allowed)
            $location = null;
            try {
                $geoService = app(GeoLocationService::class);
                $ip = $geoService->getClientIp($request);
                if ($ip) {
                    $details = $geoService->resolveIpDetails($ip);
                    if ($details) {
                        if (!empty($details['city']) && !empty($details['country'])) {
                            $location = "{$details['city']}, {$details['country']}";
                        } elseif (!empty($details['country'])) {
                            $location = $details['country'];
                        }
                    }
                }
            } catch (\Exception $e) {
                Log::warning("Failed to resolve candidate location on social signup: " . $e->getMessage());
            }

            DB::beginTransaction();
            try {
                $user = User::create([
                    'name' => $socialUser->getName() ?? explode('@', $email)[0],
                    'email' => $email,
                    'password' => Hash::make(Str::random(24)),
                    'account' => 1, // Candidate
                    'email_verified_at' => now(),
                    'location' => $location,
                    // 'avatar' => $socialUser->getAvatar(),
                    $idField => $socialUser->getId(),
                ]);

                \App\Models\Candidate::create([
                    'user_id' => $user->id,
                    'company_id' => null,
                ]);

                DB::commit();
            } catch (\Exception $e) {
                DB::rollBack();
                Log::error("Failed to register social user: " . $e->getMessage());
                return response()->json(['error' => 'Failed to create candidate account.'], 500);
            }

            // Dispatch Welcome Email
            try {
                \Illuminate\Support\Facades\Mail::to($user->email)->queue(new \App\Mail\WelcomeMail($user));
            } catch (\Exception $e) {
                Log::error("Failed to send welcome email to social candidate {$user->email}: " . $e->getMessage());
            }

            // Log signup conversion
            try {
                ConversionLog::create([
                    'user_id' => $user->id,
                    'type' => 'signup',
                    'metadata' => [
                        'ip' => $request->ip(),
                        'user_agent' => $request->userAgent(),
                        'provider' => $provider,
                    ]
                ]);
            } catch (\Exception $e) {
                Log::warning("Failed to log conversion for social signup: " . $e->getMessage());
            }
        }

        // Issue Sanctum Token
        $user->tokens()->where('name', 'auth-token')->delete();
        $abilities = ['read', 'write', $user->roleName()];
        if ($user->isAdmin()) {
            $abilities[] = 'admin';
        }

        $token = $user->createToken('auth-token', $abilities)->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->roleName(),
                'avatar' => $user->avatar,
                'phone' => $user->phone,
                'website' => $user->website,
                'location' => $user->location,
            ]
        ]);
    }
}

// I want us to enhance the resume builder feature.

// I want us to give user to upload their resume file (pdf or docx) and we populate the resume builder form with it automatically for the user to edit before saving it or downloading it again.

