<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use App\Models\Message;
use App\Models\User;
use App\Mail\UnreadMessageAlertMail;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

#[Signature('chat:send-unread-alerts')]
#[Description('Send hourly email alerts to users who have unread chat messages')]
class SendUnreadMessageAlerts extends Command
{
    /**
     * Execute the console command.
     */
    public function handle()
    {
        // Find all distinct receivers who have unread messages
        $receiverIds = Message::where('is_read', false)
            ->whereNull('deleted_at')
            ->distinct()
            ->pluck('receiver_id');

        $sent = 0;
        $skipped = 0;

        foreach ($receiverIds as $receiverId) {
            $user = User::find($receiverId);

            if (!$user) {
                continue;
            }

            // Spam protection: only send once per 55 minutes per user
            if (
                $user->last_chat_alert_sent_at &&
                $user->last_chat_alert_sent_at->diffInMinutes(now()) < 55
            ) {
                $skipped++;
                continue;
            }

            // Gather unread threads for this user
            $unreadMessages = Message::with(['sender', 'jobPosting'])
                ->where('receiver_id', $receiverId)
                ->where('is_read', false)
                ->where('is_notified', false)
                ->whereNull('deleted_at')
                ->get();

            if ($unreadMessages->isEmpty()) {
                continue;
            }

            // Group by (sender_id + job_posting_id) to build thread summaries
            $threads = [];
            foreach ($unreadMessages as $msg) {
                $key = $msg->sender_id . '_' . $msg->job_posting_id;

                if (!isset($threads[$key])) {
                    $senderName  = $msg->sender?->name ?? 'Someone';
                    $jobTitle    = $msg->jobPosting?->title ?? 'a job';

                    // Build the CTA URL based on user account type
                    // account = 1 → candidate, account = 2 → employer/company
                    if ((int) $user->account === 2) {
                        $chatUrl = config('app.frontend_url') . '/company/messages';
                    } else {
                        $chatUrl = config('app.frontend_url') . '/candidate';
                    }

                    $threads[$key] = [
                        'sender_name'  => $senderName,
                        'job_title'    => $jobTitle,
                        'unread_count' => 0,
                        'chat_url'     => $chatUrl,
                    ];
                }

                $threads[$key]['unread_count']++;
            }

            if (empty($threads)) {
                continue;
            }

            try {
                Mail::to($user->email)->queue(
                    new UnreadMessageAlertMail($user, array_values($threads))
                );

                // Record the timestamp so we don't double-send within an hour
                $user->update(['last_chat_alert_sent_at' => now()]);
                
                // Mark these specific messages as notified so we don't alert about them again
                Message::whereIn('id', $unreadMessages->pluck('id'))->update(['is_notified' => true]);

                $sent++;
                Log::info("Unread chat alert sent to user #{$receiverId} ({$user->email}) — " . count($threads) . " thread(s).");
            } catch (\Exception $e) {
                Log::error("Failed to send unread chat alert to user #{$receiverId}: " . $e->getMessage());
            }
        }

        $this->info("Unread chat alerts processed: {$sent} sent, {$skipped} skipped (cooldown).");
    }
}
