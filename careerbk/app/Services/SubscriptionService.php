<?php

namespace App\Services;

use App\Models\Company;
use App\Models\CompanySubscription;
use App\Models\PricingPlan;
use App\Models\JobPosting;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;

class SubscriptionService
{
    /**
     * Get active subscription or assign default one if none exists.
     */
    public function getActiveSubscription(Company $company): CompanySubscription
    {
        $activeSub = $company->activeSubscription;

        if ($activeSub && $activeSub->isActive()) {
            return $activeSub;
        }

        // If active subscription is expired/inactive, let's mark it as expired
        if ($activeSub && !$activeSub->isActive() && $activeSub->status === 'active') {
            $activeSub->update(['status' => 'expired']);
        }

        // Auto-assign default plan if no subscription is active
        return $this->assignDefaultPlan($company);
    }

    /**
     * Assign the default pricing plan to a company.
     */
    public function assignDefaultPlan(Company $company): CompanySubscription
    {
        // Find default plan (type = subscription, is_default = true)
        $defaultPlan = PricingPlan::where('plan_type', 'subscription')
            ->where('is_default', true)
            ->where('is_active', true)
            ->first();

        // Fallback: If no default plan exists, dynamically build or find the first active plan
        if (!$defaultPlan) {
            $defaultPlan = PricingPlan::where('plan_type', 'subscription')
                ->where('is_active', true)
                ->first();
        }

        // Fallback 2: Create a basic default plan if database is completely empty
        if (!$defaultPlan) {
            $defaultPlan = PricingPlan::create([
                'name' => 'Basic Plan (Default)',
                'price' => 0.00,
                'price_ngn' => 0.00,
                'price_usd' => 0.00,
                'plan_type' => 'subscription',
                'type' => 'subscription',
                'is_default' => true,
                'is_active' => true,
                'duration_days' => 3650, // 10 years for default
                'description' => 'Standard free tier plan assigned to all new companies.',
                'features' => [
                    'max_job_posts' => 3,
                    'max_applicants_per_job' => 20,
                    'technical_tests' => false,
                    'job_analytics' => false,
                    'priority_support' => false,
                    'instant_job_posting' => false
                ]
            ]);
        }

        // Check if there is already an active/active default subscription to avoid duplicates
        $existing = CompanySubscription::where('company_id', $company->id)
            ->where('pricing_plan_id', $defaultPlan->id)
            ->where('status', 'active')
            ->first();

        if ($existing && $existing->isActive()) {
            return $existing;
        }

        // Create new active default subscription
        return CompanySubscription::create([
            'company_id' => $company->id,
            'pricing_plan_id' => $defaultPlan->id,
            'status' => 'active',
            'starts_at' => Carbon::now(),
            'expires_at' => null, // Lifetime/Default plan doesn't expire
        ]);
    }

    /**
     * Check if a feature is enabled.
     */
    public function hasFeature(Company $company, string $key): bool
    {
        $sub = $this->getActiveSubscription($company);
        return $sub->hasFeature($key);
    }

    /**
     * Get numerical limit of a feature.
     */
    public function getLimit(Company $company, string $key, int $default = 0): int
    {
        $sub = $this->getActiveSubscription($company);
        return $sub->getLimit($key, $default);
    }

    /**
     * Check if company can post a new job.
     */
    public function checkJobPostingLimit(Company $company): bool
    {
        $limit = $this->getLimit($company, 'max_job_posts', 0);
        
        $sub = $this->getActiveSubscription($company);
        $query = JobPosting::where('company_id', $company->id);
        if ($sub && $sub->starts_at) {
            $query->where('created_at', '>=', $sub->starts_at);
        }
        $createdJobs = $query->count();

        return $createdJobs < $limit;
    }

    /**
     * Check if a job can receive another application.
     */
    public function checkApplicantLimit(Company $company, JobPosting $job): bool
    {
        $limit = $this->getLimit($company, 'max_applicants_per_job', 0);
        
        $sub = $this->getActiveSubscription($company);
        $query = $job->applications();
        if ($sub && $sub->starts_at) {
            $query->where('job_applications.created_at', '>=', $sub->starts_at);
        }
        $applicationsCount = $query->count();

        return $applicationsCount < $limit;
    }

    /**
     * Activate a purchased subscription.
     */
    public function activateSubscription(Company $company, PricingPlan $plan, ?int $transactionId = null): CompanySubscription
    {
        // Deactivate existing active subscriptions
        CompanySubscription::where('company_id', $company->id)
            ->where('status', 'active')
            ->update(['status' => 'expired']);

        // Create new active subscription
        $duration = $plan->duration_days ?: 30;
        
        return CompanySubscription::create([
            'company_id' => $company->id,
            'pricing_plan_id' => $plan->id,
            'status' => 'active',
            'starts_at' => Carbon::now(),
            'expires_at' => Carbon::now()->addDays($duration),
            'transaction_id' => $transactionId,
        ]);
    }
}
