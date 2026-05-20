<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\PricingPlan;
use App\Models\Transaction;
use App\Models\JobPromotion;
use App\Models\JobPosting;
use App\Models\AdvertBooking;
use App\Models\User;
use App\Payments\PaymentManager;
use App\Services\CurrencyService;
use App\Services\SubscriptionService;
use App\Services\BrevoService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class PaymentController extends Controller
{
    /**
     * List transactions for the current user.
     */
    public function history(Request $request)
    {
        try {
            $transactions = Transaction::where('user_id', $request->user()->id)
                ->with(['pricingPlan', 'company', 'jobPosting'])
                ->latest()
                ->paginate(15);

            return response()->json($transactions);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch transaction history'], 500);
        }
    }

    /**
     * Initialize a payment for a specific plan.
     */
    public function initialize(Request $request)
    {
        try {
            $request->validate([
                'pricing_plan_id' => 'required|exists:pricing_plans,id',
                'company_id' => 'required|exists:companies,id',
                'job_posting_id' => 'nullable|exists:job_postings,id',
                'gateway' => 'required|string',
                'page_type' => 'nullable|string',
            ]);

            $plan = PricingPlan::findOrFail($request->pricing_plan_id);
            $user = $request->user();

            // Geolocation and currency resolving
            $currencyService = app(CurrencyService::class);
            $currency = $currencyService->detectCurrency($request);
            $amount = $currencyService->getPriceForModel($plan, $currency);

            // Create transaction
            $transaction = Transaction::create([
                'user_id' => $user->id,
                'company_id' => $request->company_id,
                'pricing_plan_id' => $plan->id,
                'job_posting_id' => $request->job_posting_id,
                'amount' => $amount,
                'currency' => $currency,
                'amount_ngn' => $currency === 'NGN' ? $amount : null,
                'amount_usd' => $currency === 'USD' ? $amount : null,
                'gateway' => $request->gateway,
                'reference' => 'TXN_' . Str::random(12),
                'page_type' => $request->page_type ?? 'subscription',
                'status' => 'pending',
                'metadata' => [
                    'type' => 'subscription',
                    'pricing_plan_id' => $plan->id,
                ]
            ]);

            $gateway = PaymentManager::make($request->gateway);
            $paymentData = $gateway->initialize($transaction);

            return response()->json([
                'status' => 'success',
                'transaction' => $transaction,
                'payment_data' => $paymentData,
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            if (isset($transaction)) {
                $transaction->update(['status' => 'failed', 'metadata' => ['error' => $e->getMessage()]]);
            }
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    /**
     * Handle callback after payment.
     */
    public function callback(Request $request)
    {
        $reference = $request->input('reference') 
            ?? $request->input('tx_ref') 
            ?? $request->input('paymentReference') 
            ?? $request->input('order_id');
        $gatewayName = $request->route('gateway');

        $transaction = Transaction::where('reference', $reference)->firstOrFail();

        if ($transaction->status === 'completed') {
            return response()->json(['status' => 'success', 'message' => 'Payment already verified']);
        }

        try {
            $gateway = PaymentManager::make($gatewayName);
            $isVerified = $gateway->verify($reference);
            $frontendUrl = config('app.frontend_url', 'http://localhost:3300');

            $user = $transaction->user;
            $isCandidate = $user && ($user->account === 1 || $user->isUser());
            $path = $isCandidate ? 'candidate' : 'company';

            if ($isVerified) {
                $transaction->update(['status' => 'completed']);
                
                // Trigger logic to activate job posting, subscription, promotion or ad slot
                $this->activateProduct($transaction);

                return redirect()->away("{$frontendUrl}/{$path}/checkout/success?reference={$reference}");
            }

            return redirect()->away("{$frontendUrl}/{$path}/checkout/failure?reference={$reference}");
        } catch (\Exception $e) {
            Log::error("Payment callback verification failed: " . $e->getMessage());
            $frontendUrl = config('app.frontend_url', 'http://localhost:3300');
            
            $user = $transaction->user;
            $isCandidate = $user && ($user->account === 1 || $user->isUser());
            $path = $isCandidate ? 'candidate' : 'company';

            return redirect()->away("{$frontendUrl}/{$path}/checkout/failure?reference={$reference}&error=" . urlencode($e->getMessage()));
        }
    }

    /**
     * Activating purchased items dynamically.
     */
    protected function activateProduct(Transaction $transaction)
    {
        $metadata = $transaction->metadata ?? [];
        $type = $metadata['type'] ?? ($transaction->pricingPlan ? 'subscription' : null);

        if ($type === 'subscription' && $transaction->pricing_plan_id) {
            $company = $transaction->company;
            $plan = $transaction->pricingPlan;
            if ($company && $plan) {
                app(SubscriptionService::class)->activateSubscription($company, $plan, $transaction->id);
            }
        }

        if ($type === 'job_promotion') {
            $promotionId = $metadata['job_promotion_id'] ?? null;
            if ($promotionId) {
                $promotion = JobPromotion::with('promotionPackage')->find($promotionId);
                if ($promotion) {
                    $days = $promotion->days_purchased;
                    
                    // Check if the job posting has a currently active promotion
                    $activePromotion = JobPromotion::where('job_posting_id', $promotion->job_posting_id)
                        ->where('status', 'active')
                        ->where('ends_at', '>', Carbon::now())
                        ->with('promotionPackage')
                        ->first();

                    $startsAt = Carbon::now();
                    $endsAt = Carbon::now()->addDays($days);

                    if ($activePromotion && $activePromotion->promotionPackage) {
                        $currentPackage = $activePromotion->promotionPackage;
                        $newPackage = $promotion->promotionPackage;

                        if ($currentPackage && $newPackage) {
                            $currency = $promotion->currency_paid;
                            $isHigherPrice = false;
                            
                            if ($currency === 'USD') {
                                $isHigherPrice = (float)$newPackage->price_usd_per_day > (float)$currentPackage->price_usd_per_day;
                            } else {
                                $isHigherPrice = (float)$newPackage->price_ngn_per_day > (float)$currentPackage->price_ngn_per_day;
                            }

                            if ($isHigherPrice) {
                                // Higher pricing: no of days resets (new days from now)
                                $startsAt = Carbon::now();
                                $endsAt = Carbon::now()->addDays($days);
                            } else {
                                // Lower or equal pricing: add to remaining days
                                $startsAt = Carbon::now();
                                $endsAt = Carbon::parse($activePromotion->ends_at)->addDays($days);
                            }
                        }

                        // Expire the old promotion so only the new one is active
                        $activePromotion->update([
                            'status' => 'expired',
                            'ends_at' => Carbon::now()
                        ]);
                    }

                    $promotion->update([
                        'status' => 'active',
                        'starts_at' => $startsAt,
                        'ends_at' => $endsAt,
                    ]);

                    // Update polymorphic link back to transaction
                    $transaction->update([
                        'transactionable_type' => JobPromotion::class,
                        'transactionable_id' => $promotion->id,
                    ]);

                    // Sync flags to JobPosting
                    $job = $promotion->jobPosting;
                    if ($job) {
                        $features = $promotion->promotionPackage->features ?? [];
                        
                        $job->update([
                            'is_promoted' => true,
                            'is_homepage_featured' => (bool) ($features['homepage_featured'] ?? false),
                            'is_advert_placed' => (bool) ($features['advert_slot_placement'] ?? false),
                            'promotion_ends_at' => $endsAt,
                        ]);

                        // Log email blast requirement
                        if (!empty($features['email_blast_to_candidates'])) {
                            Log::info("Job promotion candidate database email blast required for Job ID: " . $job->id);

                            try {
                                $candidates = User::where('account', 1)
                                    ->whereNull('suspended_at')
                                    ->get();

                                $brevo = app(BrevoService::class);
                                foreach ($candidates as $candidate) {
                                    $settings = $candidate->settings;
                                    $prefs = $settings->preferences ?? [];
                                    $sendSponsorEmails = (bool) ($prefs['send_sponsor_emails'] ?? true);

                                    if (!$sendSponsorEmails) {
                                        continue;
                                    }

                                    $jobUrl = config('app.frontend_url') . '/jobs/' . $job->slug;
                                    $companyName = $job->company->name ?? 'N/A';
                                    
                                    $htmlContent = "
                                        <div style='font-family: sans-serif; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #f1f5f9; border-radius: 12px;'>
                                            <h3 style='color: #0f172a;'>Hello {$candidate->name},</h3>
                                            <p>A premier employer has just sponsored a high-priority job matching your profile preferences!</p>
                                            <div style='background-color: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;'>
                                                <p style='margin: 0 0 8px 0;'><strong>Job Title:</strong> <span style='color: #0f172a; font-weight: bold;'>{$job->title}</span></p>
                                                <p style='margin: 0 0 8px 0;'><strong>Company:</strong> {$companyName}</p>
                                                <p style='margin: 0;'><strong>Location:</strong> " . ($job->location ?? 'Remote') . "</p>
                                            </div>
                                            <p style='margin-bottom: 25px;'>Click the secure button below to view full details and apply before the listing closes:</p>
                                            <a href='{$jobUrl}' style='display: inline-block; padding: 12px 24px; background-color: #2563eb; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 14px;'>View & Apply Now</a>
                                            <hr style='border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;' />
                                            <p style='font-size: 11px; color: #94a3b8; line-height: 1.5;'>
                                                You received this sponsored job alert based on your active notification preferences. 
                                                You can manage or disable these emails anytime inside your Candidate Dashboard Settings.
                                            </p>
                                        </div>
                                    ";

                                    $brevo->sendEmail(
                                        $candidate->email,
                                        $candidate->name,
                                        "Sponsored Match: {$job->title} at {$companyName}",
                                        $htmlContent
                                    );
                                }
                            } catch (\Exception $blastEx) {
                                Log::error("Failed to run sponsored job email blast: " . $blastEx->getMessage());
                            }
                        }
                    }
                }
            }
        }

        if ($type === 'advert_booking') {
            $bookingId = $metadata['advert_booking_id'] ?? null;
            if ($bookingId) {
                $booking = AdvertBooking::find($bookingId);
                if ($booking) {
                    $booking->update([
                        'status' => 'pending_review'
                    ]);

                    $transaction->update([
                        'transactionable_type' => AdvertBooking::class,
                        'transactionable_id' => $booking->id,
                    ]);
                    
                    $slot = $booking->advertSlot;
                    if ($slot) {
                        $slot->update(['is_vacant' => false]);
                    }
                }
            }
        }
    }

    /**
     * Initialize payment for an existing pending transaction (e.g. Job Promotions or Ad slots).
     */
    public function payPending(Request $request)
    {
        try {
            $request->validate([
                'transaction_id' => 'required|exists:transactions,id',
                'gateway' => 'required|string',
            ]);

            $transaction = Transaction::where('user_id', $request->user()->id)
                ->where('status', 'pending')
                ->findOrFail($request->transaction_id);

            // Update the gateway if the user selected a different one than initially specified
            $transaction->update(['gateway' => $request->gateway]);

            $gateway = PaymentManager::make($request->gateway);
            $paymentData = $gateway->initialize($transaction);

            return response()->json([
                'status' => 'success',
                'transaction' => $transaction,
                'payment_data' => $paymentData,
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'error'  => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 400);
        }
    }
}
