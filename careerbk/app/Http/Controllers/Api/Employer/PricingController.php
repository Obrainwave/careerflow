<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\PricingPlan;
use App\Models\Company;
use App\Models\JobPosting;
use App\Services\CurrencyService;
use App\Services\SubscriptionService;
use Illuminate\Http\Request;

class PricingController extends Controller
{
    /**
     * List active pricing plans for employers.
     */
    public function index(Request $request)
    {
        try {
            $currencyService = app(CurrencyService::class);
            $currency = $currencyService->detectCurrency($request);

            $plans = PricingPlan::where('is_active', true)
                ->where('plan_type', 'subscription')
                ->orderBy('sort_order')
                ->orderBy('price_ngn')
                ->get()
                ->map(function ($plan) use ($currencyService, $currency) {
                    $plan->price = $currencyService->getPriceForModel($plan, $currency);
                    $plan->currency = $currency;
                    $plan->display_price = $plan->price;
                    $plan->display_currency = $plan->currency;
                    return $plan;
                });

            return response()->json($plans);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch pricing plans', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Get the employer's current active subscription.
     */
    public function subscription(Request $request)
    {
        try {
            $company = Company::where('user_id', $request->user()->id)->first();

            if (!$company) {
                return response()->json(['error' => 'No business profile found. Please create a company first.'], 404);
            }

            $subscriptionService = app(SubscriptionService::class);
            $activeSub = $subscriptionService->getActiveSubscription($company);

            $activeSub->load('pricingPlan');

            $currencyService = app(CurrencyService::class);
            $currency = $currencyService->detectCurrency($request);

            $createdJobsQuery = JobPosting::where('company_id', $company->id);
            if ($activeSub->starts_at) {
                $createdJobsQuery->where('created_at', '>=', $activeSub->starts_at);
            }
            $createdJobs = $createdJobsQuery->count();
            $maxJobs = $activeSub->getLimit('max_job_posts', 0);

            return response()->json([
                'subscription' => $activeSub,
                'currency' => $currency,
                'gateways' => $currencyService->getGateways($currency),
                'usage' => [
                    'jobs_posted' => $createdJobs,
                    'max_jobs' => $maxJobs,
                    'jobs_remaining' => max(0, $maxJobs - $createdJobs),
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch subscription', 'details' => $e->getMessage()], 500);
        }
    }
}
