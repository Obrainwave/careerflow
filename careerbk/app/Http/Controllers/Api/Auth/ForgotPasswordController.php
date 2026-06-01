<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use App\Services\BrevoService;
use Illuminate\Validation\ValidationException;

class ForgotPasswordController extends Controller
{
    /**
     * POST /api/auth/forgot-password
     * Generates an OTP and sends it via email.
     */
    public function sendOtp(Request $request, BrevoService $brevo)
    {
        try {
            $request->validate([
                'email' => 'required|email|exists:users,email'
            ], [
                'email.exists' => 'No account found with this email address.'
            ]);

            $user = User::where('email', $request->email)->first();

            $verificationCode = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
            $expiresAt = now()->addMinutes(60);
            \Log::info("Generated OTP for {$user->email}: {$verificationCode} (expires at {$expiresAt})");

            $user->update([
                'verification_code' => $verificationCode,
                'verification_expires_at' => $expiresAt,
            ]);

            try {
                $htmlContent = view('emails.forgot-password', [
                    'otp'  => $verificationCode,
                    'user' => $user
                ])->render();

                $brevo->sendEmail($user->email, $user->name, 'Reset your CareerFlow Password', $htmlContent);
            } catch (\Exception $e) {
                Log::error("Failed to send forgot password email to {$user->email}: " . $e->getMessage());
                return response()->json(['error' => 'Failed to send reset email. Please try again later.'], 500);
            }

            return response()->json([
                'message' => 'A password reset code has been sent to your email address.',
                'email'   => $user->email,
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Forgot password failed: ' . $e->getMessage());
            return response()->json(['error' => 'An unexpected error occurred. Please try again.'], 500);
        }
    }

    /**
     * POST /api/auth/reset-password
     * Verifies the OTP and resets the password.
     */
    public function resetPassword(Request $request)
    {
        try {
            $request->validate([
                'email'    => 'required|email|exists:users,email',
                'code'     => 'required|string',
                'password' => [
                    'required',
                    'string',
                    'min:8',
                    'confirmed',
                    'regex:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/',
                ],
            ], [
                'password.regex' => 'Password must contain at least one uppercase letter, one lowercase letter, and one number.',
                'email.exists'   => 'No account found with this email address.'
            ]);

            $user = User::where('email', $request->email)->first();

            if ($user->verification_code !== $request->code) {
                return response()->json(['error' => 'Invalid reset code.'], 400);
            }

            if (now()->greaterThan($user->verification_expires_at)) {
                return response()->json(['error' => 'The reset code has expired. Please request a new one.'], 400);
            }

            $user->update([
                'password' => Hash::make($request->password),
                'verification_code' => null,
                'verification_expires_at' => null,
            ]);

            return response()->json([
                'message' => 'Password has been successfully reset. You can now log in.',
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Reset password failed: ' . $e->getMessage());
            return response()->json(['error' => 'An unexpected error occurred. Please try again.'], 500);
        }
    }
}
