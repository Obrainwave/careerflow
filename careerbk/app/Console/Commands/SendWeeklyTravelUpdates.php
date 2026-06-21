<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use App\Models\User;
use App\Models\Destination;
use App\Mail\WeeklyTravelUpdatesMail;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

#[Signature('alerts:weekly-travel-updates')]
#[Description('Send weekly travel & career path destination digest emails to candidates who have opted in')]
class SendWeeklyTravelUpdates extends Command
{
    public function handle(): void
    {
        // Fetch the 6 most recently updated active destinations
        $destinations = Destination::where('is_active', true)
            ->orderBy('updated_at', 'desc')
            ->limit(6)
            ->get();

        if ($destinations->isEmpty()) {
            $this->info('No active destinations found. Skipping weekly travel digest.');
            return;
        }

        $candidates = User::where('account', 1)
            ->whereNull('suspended_at')
            ->get();

        $sent = 0;
        $skipped = 0;

        foreach ($candidates as $user) {
            // Check weekly_travel_updates_alert preference (on by default)
            $prefs = $user->settings->preferences ?? [];
            if (array_key_exists('weekly_travel_updates_alert', $prefs) && !$prefs['weekly_travel_updates_alert']) {
                $skipped++;
                continue;
            }

            // Spam guard: only send once every 6 days
            if (
                $user->last_weekly_digest_sent_at &&
                $user->last_weekly_digest_sent_at->diffInDays(now()) < 6
            ) {
                $skipped++;
                continue;
            }

            try {
                Mail::to($user->email)->queue(new WeeklyTravelUpdatesMail($user, $destinations));
                $user->update(['last_weekly_digest_sent_at' => now()]);
                $sent++;
                Log::info("Weekly travel digest sent to {$user->email}");
            } catch (\Exception $e) {
                Log::error("Failed to send weekly travel digest to {$user->email}: " . $e->getMessage());
            }
        }

        $this->info("Weekly travel digest: {$sent} sent, {$skipped} skipped.");
    }
}
