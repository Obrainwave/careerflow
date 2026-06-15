<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdvertSlot;
use App\Models\AdvertBooking;
use App\Models\Company;
use App\Models\Transaction;
use App\Services\CurrencyService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Carbon\Carbon;

class AdvertBookingController extends Controller
{
    /**
     * List active vacant slots with resolved currency price.
     */
    public function slots(Request $request)
    {
        try {
            $currencyService = app(CurrencyService::class);
            $currency = $currencyService->detectCurrency($request);

            $slots = AdvertSlot::where('is_active', true)
                ->get()
                ->map(function ($slot) use ($currencyService, $currency) {
                    $slot->display_price_per_day = $currencyService->getPriceForModel($slot, $currency);
                    $slot->display_currency = $currency;
                    return $slot;
                });

            return response()->json($slots);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch advert slots', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Book a slot and initiate a checkout payment session.
     */
    public function book(Request $request)
    {
        try {
            
            // Auto-fill email from authenticated user if not provided
            $advertiserEmail = $request->advertiser_email
                ?? ($request->user()?->email)
                ?? null;

            $request->merge(['advertiser_email' => $advertiserEmail]);

            $request->validate([
                'advert_slot_id'   => 'required|exists:advert_slots,id',
                'advertiser_name'  => 'required|string|max:255',
                'advertiser_email' => 'required|email|max:255',
                'advertiser_phone' => 'nullable|string|max:30',
                'media_file'       => 'required|file|image|max:10240',
                'media_url'        => 'nullable|url|max:2048',
                'days_purchased'   => 'required|integer|min:1|max:365',
            ]);

            $slot = AdvertSlot::where('is_active', true)->findOrFail($request->advert_slot_id);

            // Enforce image dimensions if the slot specifies them (format: "WIDTHxHEIGHT")
            if ($request->hasFile('media_file') && $slot->dimensions) {
                [$requiredW, $requiredH] = array_map('intval', explode('x', strtolower($slot->dimensions)));
                if ($requiredW > 0 && $requiredH > 0) {
                    $imageSize = getimagesize($request->file('media_file')->getRealPath());
                    if (!$imageSize) {
                        throw ValidationException::withMessages([
                            'media_file' => "Could not read the uploaded image. Please upload a valid PNG, JPG or GIF.",
                        ]);
                    }
                    [$uploadedW, $uploadedH] = [$imageSize[0], $imageSize[1]];
                    if ($uploadedW !== $requiredW || $uploadedH !== $requiredH) {
                        throw ValidationException::withMessages([
                            'media_file' => "Your creative must be exactly {$requiredW}×{$requiredH}px. "
                                . "Uploaded image is {$uploadedW}×{$uploadedH}px. "
                                . "Please resize and try again.",
                        ]);
                    }
                }
            }

            $path = null;
            if ($request->hasFile('media_file')) {
                $path = $request->file('media_file')->store('creatives', 'public');
            }

            if (!$path) {
                return response()->json(['error' => 'Failed to upload ad creative file.'], 500);
            }

            // Optional company attachment if the user is authenticated
            $companyId = null;
            if ($request->user()) {
                $company = Company::where('user_id', $request->user()->id)->first();
                if ($company) {
                    $companyId = $company->id;
                }
            }

            // Resolve currency and price
            $currencyService = app(CurrencyService::class);
            $currency = $currencyService->detectCurrency($request);
            $pricePerDay = $currencyService->getPriceForModel($slot, $currency);
            $totalAmount = (float) ($pricePerDay * $request->days_purchased);

            // Create Pending Booking record
            $booking = AdvertBooking::create([
                'advert_slot_id' => $slot->id,
                'company_id' => $companyId,
                'advertiser_name' => $request->advertiser_name,
                'advertiser_email' => $request->advertiser_email,
                'advertiser_phone' => $request->advertiser_phone,
                'media_file' => asset('storage/' . $path), // Publicly accessible fully-qualified URL
                'media_url' => $request->media_url,
                'days_purchased' => $request->days_purchased,
                'currency_paid' => $currency,
                'amount_paid' => $totalAmount,
                'status' => 'pending_payment', // flips to 'pending_review' after verification
            ]);

            // Create pending Transaction
            $transaction = Transaction::create([
                'user_id'    => $request->user()?->id ?? auth()->id(),
                'company_id' => $companyId,
                'amount' => $totalAmount,
                'currency' => $currency,
                'amount_ngn' => $currency === 'NGN' ? $totalAmount : null,
                'amount_usd' => $currency === 'USD' ? $totalAmount : null,
                'status' => 'pending',
                'reference' => 'ADV-' . Str::upper(Str::random(12)),
                'gateway' => $currency === 'NGN' ? 'paystack' : 'nowpayments',
                'page_type' => 'advert',
                'transactionable_type' => AdvertBooking::class,
                'transactionable_id' => $booking->id,
                'metadata' => [
                    'type' => 'advert_booking',
                    'advert_booking_id' => $booking->id,
                    'advert_slot_id' => $slot->id,
                    'days' => $request->days_purchased,
                ],
            ]);

            // Attach transaction back to booking
            $booking->update(['transaction_id' => $transaction->id]);

            return response()->json([
                'success' => true,
                'booking' => $booking,
                'transaction' => $transaction,
                'gateways' => $currencyService->getGateways($currency),
            ]);
        } catch (ValidationException $e) {
            return response()->json(['errors' => $e->errors()], 422);
        } catch (\Exception $e) {
            \Log::error('AdvertBooking store failed: ' . $e->getMessage() . ' ' . $e->getTraceAsString());
            return response()->json(['error' => 'Failed to book slot', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * GET /api/adverts/active?placement=right_sidebar_top
     *
     * Returns a currently-active advert booking for the requested placement slot.
     * When multiple bookings compete for the same slot, one is selected at random
     * to ensure fair rotation across advertisers.
     * Returns null if no active booking exists for the placement (frontend falls back to house ad).
     */
    public function serve(Request $request)
    {
        try {
            $placement = $request->query('placement');

            if ($placement) {
                $slot = \App\Models\AdvertSlot::where('placement', $placement)->first();
                if ($slot && !$slot->is_active) {
                    return response()->json(['is_active' => false]);
                }
            }

            $query = AdvertBooking::with(['advertSlot'])
                ->where('status', 'active')
                ->where('starts_at', '<=', Carbon::now())
                ->where('ends_at', '>=', Carbon::now());

            if ($placement) {
                $query->whereHas('advertSlot', function ($q) use ($placement) {
                    $q->where('placement', $placement)
                      ->where('is_active', true);
                });
            }

            // Collect all active candidates and pick one at random for fair rotation
            $candidates = $query->get();

            if ($candidates->isEmpty()) {
                return response()->json(null);
            }

            $booking = $candidates->random();

            return response()->json([
                'id'               => $booking->id,
                'media_file'       => $booking->media_file,
                'media_url'        => $booking->media_url,
                'advertiser_name'  => $booking->advertiser_name,
                'ends_at'          => $booking->ends_at,
                'slot' => [
                    'name'       => $booking->advertSlot?->name,
                    'placement'  => $booking->advertSlot?->placement,
                    'dimensions' => $booking->advertSlot?->dimensions,
                ],
            ]);
        } catch (\Exception $e) {
            return response()->json(null); // Fail silently — frontend shows house ad
        }
    }

    /**
     * List all advert bookings made by the authenticated user.
     */
    public function index(Request $request)
    {
        try {
            $user = $request->user();
            if (!$user) {
                return response()->json(['error' => 'Unauthenticated'], 401);
            }

            $userId = $user->id;
            $company = Company::where('user_id', $userId)->first();
            $companyId = $company ? $company->id : null;

            $bookings = AdvertBooking::with(['advertSlot', 'transaction'])
                ->where(function ($q) use ($userId, $companyId) {
                    if ($companyId) {
                        $q->where('company_id', $companyId);
                    }
                    $q->orWhereHas('transaction', function ($transQ) use ($userId) {
                        $transQ->where('user_id', $userId);
                    });
                })
                ->latest()
                ->get();

            return response()->json($bookings);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to fetch your advert bookings',
                'details' => $e->getMessage()
            ], 500);
        }
    }
}
