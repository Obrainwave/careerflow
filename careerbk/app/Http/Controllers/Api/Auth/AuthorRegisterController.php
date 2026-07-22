<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Models\Author;
use App\Models\AuthorPaymentInfo;
use App\Models\User;
use App\Models\Wallet;
use App\Services\GeoLocationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class AuthorRegisterController extends Controller
{
    /**
     * POST /api/author/register
     */
    public function __invoke(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => 'required|string|max:255',
                'email' => 'required|email|unique:users,email',
                'password' => [
                    'required',
                    'string',
                    'min:8',
                    'confirmed',
                    'regex:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/',
                ],
                'phone' => 'nullable|string',
                'country_id' => 'required|exists:countries,id',
                'writing_skill' => 'required|string|min:300',
            ], [
                'password.regex' => 'Password must contain at least one uppercase letter, one lowercase letter, and one number.',
                'email.unique' => 'An account with this email already exists.',
            ]);

            // Resolve candidates geographic location from signup IP
            $location = null;
            try {
                $geoService = app(GeoLocationService::class);
                $ip = $geoService->getClientIp($request);
                if ($ip) {
                    $details = $geoService->resolveIpDetails($ip);
                    if ($details && !empty($details['country'])) {
                        if (!empty($details['city'])) {
                            $location = "{$details['city']}, {$details['country']}";
                        } else {
                            $location = $details['country'];
                        }
                    }
                }
            } catch (\Exception $e) {
                Log::warning("Failed to resolve author location on signup: " . $e->getMessage());
            }

            DB::beginTransaction();

            $verificationCode = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
            $expiresAt = now()->addHour();

            // Create the User record
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => Hash::make($data['password']),
                'phone' => $data['phone'] ?? null,
                'account' => 4, // 4 = author
                'verification_code' => $verificationCode,
                'verification_expires_at' => $expiresAt,
                'location' => $location,
            ]);

            // Create the Author record
            $author = Author::create([
                'user_id' => $user->id,
                'name' => $data['name'],
                // Save writing skill to about so it is not lost, can be overwritten on profile completion
                'about' => $data['writing_skill'],
            ]);

            // Create Wallet
            Wallet::create([
                'owner_type' => Author::class,
                'owner_id' => $author->id,
            ]);

            // Create AuthorPaymentInfo
            AuthorPaymentInfo::create([
                'author_id' => $author->id,
                'is_complete' => false,
            ]);

            DB::commit();

            // Dispatch Verification Email
            try {
                \App\Jobs\SendVerificationEmailJob::dispatch($user, $verificationCode);
            } catch (\Exception $e) {
                Log::error("Failed to dispatch verification email job to {$user->email}: " . $e->getMessage());
            }

            return response()->json([
                'message' => 'Registration successful. Please check your email for the verification code.',
                'email' => $user->email,
                'requires_verification' => true
            ], 201);

        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Author registration failed: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json(['error' => 'Registration failed. Please try again.'], 500);
        }
    }
}
