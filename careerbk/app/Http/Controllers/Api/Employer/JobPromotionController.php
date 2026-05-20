<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\JobPosting;
use App\Models\JobPromotion;
use App\Models\JobPromotionPackage;
use App\Models\Company;
use App\Models\Transaction;
use App\Services\CurrencyService;
use Illuminate\Http\Request;
use Carbon\Carbon;
use Illuminate\Support\Str;

class JobPromotionController extends Controller
{
    /**
     * List all active promotion packages with current currency.
     */
    public function packages(Request $request)
    {
        try {
            $currencyService = app(CurrencyService::class);
            $currency = $currencyService->detectCurrency($request);

            $packages = JobPromotionPackage::where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('price_ngn_per_day')
                ->get()
                ->map(function ($pkg) use ($currencyService, $currency) {
                    $pkg->display_price_per_day = $currencyService->getPriceForModel($pkg, $currency);
                    $pkg->display_currency = $currency;
                    return $pkg;
                });

            return response()->json($packages);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch packages', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * List active promotions for employer's company.
     */
    public function active(Request $request)
    {
        try {
            $company = Company::where('user_id', $request->user()->id)->first();
            if (!$company) {
                return response()->json(['error' => 'Company not found.'], 404);
            }

            $promotions = JobPromotion::where('company_id', $company->id)
                ->with(['jobPosting', 'promotionPackage'])
                ->latest()
                ->get();

            return response()->json($promotions);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch active promotions'], 500);
        }
    }

    /**
     * Initiate a promotion checkout session.
     */
    public function initiate(Request $request)
    {
        try {
            $request->validate([
                'job_posting_id' => 'required|exists:job_postings,id',
                'job_promotion_package_id' => 'required|exists:job_promotion_packages,id',
                'days_purchased' => 'required|integer|min:1|max:365',
            ]);

            $company = Company::where('user_id', $request->user()->id)->first();
            if (!$company) {
                return response()->json(['error' => 'Company profile not found. Please complete profile first.'], 403);
            }

            // Verify job belongs to company
            $job = JobPosting::where('company_id', $company->id)->findOrFail($request->job_posting_id);

            // Fetch package
            $package = JobPromotionPackage::where('is_active', true)->findOrFail($request->job_promotion_package_id);

            // Resolve currency and price
            $currencyService = app(CurrencyService::class);
            $currency = $currencyService->detectCurrency($request);
            $pricePerDay = $currencyService->getPriceForModel($package, $currency);
            $totalAmount = (float) ($pricePerDay * $request->days_purchased);

            // Create Pending JobPromotion record
            $promotion = JobPromotion::create([
                'job_posting_id' => $job->id,
                'job_promotion_package_id' => $package->id,
                'company_id' => $company->id,
                'days_purchased' => $request->days_purchased,
                'currency_paid' => $currency,
                'amount_paid' => $totalAmount,
                'status' => 'pending', // flips to 'active' on success callback
            ]);

            // Create Transaction record
            $transaction = Transaction::create([
                'user_id' => $request->user()->id,
                'company_id' => $company->id,
                'amount' => $totalAmount,
                'currency' => $currency,
                'amount_ngn' => $currency === 'NGN' ? $totalAmount : null,
                'amount_usd' => $currency === 'USD' ? $totalAmount : null,
                'status' => 'pending',
                'reference' => 'PROM-' . Str::upper(Str::random(12)),
                'gateway' => $currency === 'NGN' ? 'paystack' : 'nowpayments',
                'page_type' => 'promotion',
                'transactionable_type' => JobPromotion::class,
                'transactionable_id' => $promotion->id,
                'metadata' => [
                    'type' => 'job_promotion',
                    'job_promotion_id' => $promotion->id,
                    'job_posting_id' => $job->id,
                    'days' => $request->days_purchased,
                ],
            ]);

            // Attach transaction back to promotion
            $promotion->update(['transaction_id' => $transaction->id]);

            return response()->json([
                'success' => true,
                'promotion' => $promotion,
                'transaction' => $transaction,
                'gateways' => $currencyService->getGateways($currency),
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['errors' => $e->errors()], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to initiate promotion', 'details' => $e->getMessage()], 500);
        }
    }
}
