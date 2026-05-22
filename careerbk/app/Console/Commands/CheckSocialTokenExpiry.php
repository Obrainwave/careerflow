<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\SocialAccount;
use App\Models\Setting;
use Carbon\Carbon;
use Illuminate\Support\Facades\Mail;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;

#[Signature('social:check-token-expiry')]
#[Description('Check social tokens for upcoming expiration and alert admin')]
class CheckSocialTokenExpiry extends Command
{
    public function handle()
    {
        $fbAccount = SocialAccount::where('platform', 'facebook')->first();
        
        if (!$fbAccount || !$fbAccount->expires_at) {
            return;
        }

        $daysLeft = Carbon::now()->diffInDays($fbAccount->expires_at, false);
        
        if (in_array($daysLeft, [7, 3, 1])) {
            $adminEmail = Setting::get('admin_alert_email');
            
            if ($adminEmail) {
                Mail::raw("Your Facebook Page access token expires in {$daysLeft} days. Please log into the CareerFlow Admin Dashboard and renew it under CMS > Social Accounts to prevent social sharing from failing.", function ($message) use ($adminEmail, $daysLeft) {
                    $message->to($adminEmail)
                            ->subject("Action Required: Facebook Token Expires in {$daysLeft} Days");
                });
                
                $this->info("Alert email sent to {$adminEmail} for Facebook token expiring in {$daysLeft} days.");
            }
        }
    }
}
