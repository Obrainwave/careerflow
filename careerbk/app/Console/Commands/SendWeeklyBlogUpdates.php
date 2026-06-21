<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use App\Models\User;
use App\Models\BlogPost;
use App\Mail\WeeklyBlogUpdatesMail;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

#[Signature('alerts:weekly-blog-updates')]
#[Description('Send weekly blog digest emails to candidates and employers who have opted in')]
class SendWeeklyBlogUpdates extends Command
{
    public function handle(): void
    {
        // Fetch the 6 most recently published blog posts
        $posts = BlogPost::where('status', 'published')
            ->where('is_active', true)
            ->orderBy('created_at', 'desc')
            ->limit(6)
            ->get();

        if ($posts->isEmpty()) {
            $this->info('No published blog posts found. Skipping weekly blog digest.');
            return;
        }

        // Send to both candidates (account=1) and employers (account=2)
        $users = User::whereIn('account', [1, 2])
            ->whereNull('suspended_at')
            ->get();

        $sent = 0;
        $skipped = 0;

        foreach ($users as $user) {
            // Check weekly_blog_updates_alert preference (on by default)
            $prefs = $user->settings->preferences ?? [];
            if (array_key_exists('weekly_blog_updates_alert', $prefs) && !$prefs['weekly_blog_updates_alert']) {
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
                Mail::to($user->email)->queue(new WeeklyBlogUpdatesMail($user, $posts));
                $user->update(['last_weekly_digest_sent_at' => now()]);
                $sent++;
                Log::info("Weekly blog digest sent to {$user->email}");
            } catch (\Exception $e) {
                Log::error("Failed to send weekly blog digest to {$user->email}: " . $e->getMessage());
            }
        }

        $this->info("Weekly blog digest: {$sent} sent, {$skipped} skipped.");
    }
}
