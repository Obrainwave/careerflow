<?php
namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;
use App\Services\BrevoService;

class VerificationController extends Controller
{
    /**
     * POST /api/auth/verify
     */
    public function verify(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|email',
            'code'  => 'required|string|size:6',
        ]);

        $user = User::where('email', $data['email'])->first();

        if (!$user) {
            return response()->json(['error' => 'User not found.'], 404);
        }

        if ($user->email_verified_at) {
            return response()->json(['message' => 'Email already verified.'], 200);
        }

        if ($user->verification_code !== $data['code']) {
            return response()->json(['error' => 'Invalid verification code.'], 422);
        }

        if (Carbon::parse($user->verification_expires_at)->isPast()) {
            return response()->json(['error' => 'Verification code has expired.'], 422);
        }

        // Success
        $user->email_verified_at = now();
        $user->verification_code = null;
        $user->verification_expires_at = null;
        $user->save();

        // Issue token now that they are verified
        $token = $user->createToken('auth-token', ['read', 'write', $user->roleName()])->plainTextToken;

        return response()->json([
            'message' => 'Email verified successfully!',
            'token'   => $token,
            'user'    => [
                'id'     => $user->id,
                'name'   => $user->name,
                'email'  => $user->email,
                'role'   => $user->roleName(),
                'avatar' => $user->avatar,
            ],
        ], 200);
    }

    /**
     * POST /api/auth/resend-verification
     */
    public function resend(Request $request, BrevoService $brevo)
    {
        $data = $request->validate([
            'email' => 'required|email',
        ]);

        $user = User::where('email', $data['email'])->first();

        if (!$user) {
            return response()->json(['error' => 'User not found.'], 404);
        }

        if ($user->email_verified_at) {
            return response()->json(['message' => 'Email already verified.'], 200);
        }

        // Generate new code
        $verificationCode = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $user->verification_code = $verificationCode;
        $user->verification_expires_at = now()->addHour();
        $user->save();

        // --- Send Verification Email ---
        try {
            $htmlContent = view('emails.verify-email', [
                'otp'  => $verificationCode,
                'user' => $user
            ])->render();

            $brevo->sendEmail($user->email, $user->name, 'Verify your CareerFlow Account', $htmlContent);
        } catch (\Exception $e) {
            Log::error("Failed to resend verification email to {$user->email}: " . $e->getMessage());
        }

        Log::info("Verification code resent to: {$user->email}");

        return response()->json(['message' => 'New verification code sent to your email.'], 200);
    }
}
