<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use App\Services\BrevoService;
use App\Models\ConversionLog;
use App\Services\GeoLocationService;

class RegisterController extends Controller
{
    /**
     * POST /api/auth/register
     *
     * Registers a new Company user (account=2).
     * Creates a matching entry in the companies table.
     */
    public function __invoke(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => 'required|string|max:255',
                'role' => 'nullable|string|in:user,company',
                'company_name' => 'required_if:role,company|nullable|string|max:255',
                'email' => 'required|email|unique:users,email',
                'password' => [
                    'required',
                    'string',
                    'min:8',
                    'confirmed',
                    'regex:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/',
                ],
                'phone' => 'nullable|string|max:30',
                'website' => 'nullable|url|max:255',
            ], [
                'password.regex' => 'Password must contain at least one uppercase letter, one lowercase letter, and one number.',
                'email.unique' => 'An account with this email already exists.',
                'company_name.required_if' => 'The company name field is required when registering as a company.',
            ]);

            $role = $data['role'] ?? 'company';
            $accountType = ($role === 'user') ? 1 : 2;

            // Resolve candidates geographic location from signup IP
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
                Log::warning("Failed to resolve candidate location on signup: " . $e->getMessage());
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
                'account' => $accountType,
                'verification_code' => $verificationCode,
                'verification_expires_at' => $expiresAt,
                'location' => $location,
            ]);

            if ($accountType === 2) {
                // Create the Company profile record
                $slug = Str::slug($data['company_name']) . '-' . random_int(111, 999) . $user->id;

                Company::create([
                    'user_id' => $user->id,
                    'name' => $data['company_name'],
                    'slug' => $slug,
                    'website' => $data['website'] ?? null,
                ]);
            } else {
                // Create the system Candidate record
                \App\Models\Candidate::create([
                    'user_id' => $user->id,
                    'company_id' => null,
                ]);
            }

            $defaultCurrency = 'USD';
            if ($location) {
                $parts = explode(',', $location);
                $country = strtolower(trim(end($parts)));
                $countryMap = [
                    'nigeria' => 'NGN', 'united kingdom' => 'GBP', 'uk' => 'GBP',
                    'germany' => 'EUR', 'france' => 'EUR', 'italy' => 'EUR', 'spain' => 'EUR', 'netherlands' => 'EUR',
                    'canada' => 'CAD', 'australia' => 'AUD', 'south africa' => 'ZAR',
                    'ghana' => 'GHS', 'kenya' => 'KES', 'india' => 'INR', 'brazil' => 'BRL',
                    'switzerland' => 'CHF', 'japan' => 'JPY', 'singapore' => 'SGD',
                    'malaysia' => 'MYR', 'united arab emirates' => 'AED', 'uae' => 'AED',
                    'china' => 'CNY', 'saudi arabia' => 'SAR', 'usa' => 'USD', 'united states' => 'USD'
                ];
                if (isset($countryMap[$country])) {
                    $defaultCurrency = $countryMap[$country];
                }
            }

            $user->settings()->create([
                'user_type' => $accountType === 2 ? 'employer' : 'candidate',
                'currency' => $defaultCurrency,
                'receive_chats' => true,
                'receive_updates' => true,
                'preferences' => [
                    'receive_employer_emails' => true,
                    'send_sponsor_emails' => true,
                    'show_image_in_comments' => true,
                    'weekly_job_updates_alert' => true,
                    'weekly_travel_updates_alert' => true,
                    'new_job_post_alert' => false,
                    'weekly_blog_updates_alert' => true,
                ]
            ]);

            DB::commit();

            // --- Send Verification Email Asynchronously ---
            try {
                \App\Jobs\SendVerificationEmailJob::dispatch($user, $verificationCode);
            } catch (\Exception $e) {
                Log::error("Failed to dispatch verification email job to {$user->email}: " . $e->getMessage());
            }

            // --- Analytics: Log Conversion ---
            ConversionLog::create([
                'user_id' => $user->id,
                'type' => 'signup',
                'metadata' => [
                    'ip' => $request->ip(),
                    'user_agent' => $request->userAgent(),
                ]
            ]);

            // Log::info("New user registered (verification pending): {$user->email}");

            return response()->json([
                'message' => 'Registration successful. Please check your email for the verification code.',
                'email' => $user->email,
                'requires_verification' => true
            ], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Company registration failed: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json(['error' => 'Registration failed. Please try again.'], 500);
        }
    }
}
