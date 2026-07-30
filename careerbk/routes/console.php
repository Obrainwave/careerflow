<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

use Illuminate\Support\Facades\Schedule;
use Carbon\Carbon;

Schedule::call(function () {
    // 1. Expire job promotions
    $expiredPromotions = \App\Models\JobPromotion::where('status', 'active')
        ->where('ends_at', '<=', Carbon::now())
        ->get();

    foreach ($expiredPromotions as $promo) {
        $promo->update(['status' => 'expired']);

        // Check if there are other active promotions for this job
        $otherActive = \App\Models\JobPromotion::where('job_posting_id', $promo->job_posting_id)
            ->where('status', 'active')
            ->exists();

        if (!$otherActive) {
            $promo->jobPosting->update([
                'is_promoted' => false,
                'is_homepage_featured' => false,
                'is_advert_placed' => false,
                'promotion_ends_at' => null,
            ]);
        }
    }

    // 2. Expire advert bookings
    $expiredBookings = \App\Models\AdvertBooking::where('status', 'active')
        ->where('ends_at', '<=', Carbon::now())
        ->get();

    foreach ($expiredBookings as $booking) {
        $booking->update(['status' => 'expired']);

        // Mark the ad slot vacant again
        $slot = $booking->advertSlot;
        if ($slot) {
            $slot->update(['is_vacant' => true]);
        }
    }
})->daily();

Schedule::command('social:process-scheduled')->everyMinute();
Schedule::command('social:check-token-expiry')->daily();
Schedule::command('subscriptions:check-expired')->daily();
Schedule::command('ats:send-interview-reminders')->hourly();
Schedule::command('chat:send-unread-alerts')->hourly();

// Weekly digest alerts
Schedule::command('alerts:weekly-job-updates')->weeklyOn(1, '09:00');
Schedule::command('alerts:weekly-travel-updates')->weeklyOn(0, '15:00');
Schedule::command('alerts:weekly-blog-updates')->weeklyOn(0, '18:00');

// Sourced job employer acquisition — twice a week (Mon & Thu at 10:00)
Schedule::command('employers:send-sourced-reports')->days([1, 4])->at('10:00');

// New job post alerts — daily at 07:00 for candidates who opted in
Schedule::command('careerflow:send-job-alerts')->dailyAt('07:00');

// Generate interview pack questions 4 times daily at 00:00, 06:00, 12:00, 18:00
Schedule::command('interview-packs:generate-questions')->everySixHours($minutes = 0);

// Update estimated read time for interview packs twice daily
Schedule::command('interview-packs:update-read-time')->twiceDaily(1, 13);

// Synchronize exchange rates daily at 8 AM
Schedule::command('app:sync-exchange-rates')->dailyAt('08:00');

// Process Author Wallet Earnings
Schedule::job(new \App\Jobs\ProcessAuthorQualifiedViewEarnings())
    ->daily()
    ->name('process-author-view-earnings')
    ->withoutOverlapping();
