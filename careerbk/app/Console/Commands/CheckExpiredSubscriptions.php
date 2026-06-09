<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('subscriptions:check-expired')]
#[Description('Check for expired subscriptions and assign the default plan')]
class CheckExpiredSubscriptions extends Command
{
    /**
     * Execute the console command.
     */
    public function handle(\App\Services\SubscriptionService $subscriptionService)
    {
        $this->info('Checking for expired subscriptions...');

        $expiredSubscriptions = \App\Models\CompanySubscription::where('status', 'active')
            ->whereNotNull('expires_at')
            ->where('expires_at', '<', now())
            ->get();

        if ($expiredSubscriptions->isEmpty()) {
            $this->info('No expired subscriptions found.');
            return;
        }

        foreach ($expiredSubscriptions as $sub) {
            $sub->update(['status' => 'expired']);
            $this->info("Subscription ID {$sub->id} for Company ID {$sub->company_id} marked as expired.");

            // Assign default plan which naturally creates a new active subscription with fresh usages
            if ($sub->company) {
                $subscriptionService->assignDefaultPlan($sub->company);
                $this->info("Assigned default plan to Company ID {$sub->company_id}.");
            }
        }

        $this->info('Finished checking expired subscriptions.');
    }
}
