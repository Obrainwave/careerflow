<?php

namespace App\Jobs;

use App\Models\EmailCampaign;
use App\Models\EmailCampaignLog;
use App\Models\User;
use App\Models\JobAlert;
use Illuminate\Support\Facades\Mail;
use App\Mail\CampaignMail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class SendCampaignEmail implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $campaignId;

    /**
     * Create a new job instance.
     */
    public function __construct(int $campaignId)
    {
        $this->campaignId = $campaignId;
    }

    /**
     * Execute the job.
     */
    public function handle()
    {
        $campaign = EmailCampaign::find($this->campaignId);
        if (!$campaign) {
            Log::error("SendCampaignEmail: Campaign with ID {$this->campaignId} not found.");
            return;
        }

        $campaign->update(['status' => 'sending']);

        // Resolve recipients list based on target audience
        $recipients = $this->resolveRecipients($campaign->target_audience);
        $campaign->update(['total_recipients' => count($recipients)]);

        if (empty($recipients)) {
            $campaign->update(['status' => 'sent', 'sent_at' => now()]);
            return;
        }

        // Send in chunks of 50 to respect rate limits and keep it high-performance
        foreach (array_chunk($recipients, 50) as $chunk) {
            foreach ($chunk as $recipient) {
                // Check if already sent or pending log exists
                $log = EmailCampaignLog::firstOrCreate([
                    'email_campaign_id' => $campaign->id,
                    'recipient_email' => $recipient['email']
                ], [
                    'recipient_name' => $recipient['name'],
                    'status' => 'pending'
                ]);

                if ($log->status === 'sent') {
                    continue; // Skip already sent
                }

                try {
                    // Inject personalized merge tags dynamically
                    $unsubscribeUrl = rtrim(config('app.frontend_url'), '/') . '/unsubscribe?email=' . urlencode($recipient['email']);
                    
                    $personalizedContent = str_replace(
                        ['{{name}}', '{{unsubscribe_url}}', '{{subject}}'],
                        [$recipient['name'], $unsubscribeUrl, $campaign->subject],
                        $campaign->html_content
                    );

                    if ($campaign->format === 'html') {
                        $finalHtml = $personalizedContent;
                    } else {
                        // Render wrapped in existing blade email layout structure
                        $finalHtml = view('emails.campaign', [
                            'subject' => $campaign->subject,
                            'content' => $personalizedContent,
                            'unsubscribe_url' => $unsubscribeUrl
                        ])->render();
                    }

                    Mail::to($recipient['email'])->send(new CampaignMail(
                        $campaign->subject,
                        $finalHtml
                    ));

                    $log->update(['status' => 'sent']);
                    $campaign->increment('delivered_count');
                } catch (\Exception $e) {
                    Log::error("SendCampaignEmail error for {$recipient['email']}: " . $e->getMessage());
                    $log->update([
                        'status' => 'failed',
                        'error_message' => substr($e->getMessage(), 0, 500)
                    ]);
                    $campaign->increment('failed_count');
                }
            }
        }

        $campaign->update(['status' => 'sent', 'sent_at' => now()]);
    }

    /**
     * Resolve unique list of recipients.
     */
    protected function resolveRecipients(string $audience): array
    {
        $recipients = [];
        $emailsSeen = [];

        switch ($audience) {
            case 'employers':
                $users = User::where('account', 2)->whereNull('suspended_at')->get();
                foreach ($users as $u) {
                    $settings = $u->settings;
                    if ($settings && !$settings->receive_updates) {
                        continue;
                    }
                    $this->addUniqueRecipient($recipients, $emailsSeen, $u->email, $u->name);
                }
                break;

            case 'candidates':
                $users = User::where('account', 1)->whereNull('suspended_at')->get();
                foreach ($users as $u) {
                    $settings = $u->settings;
                    if ($settings && !$settings->receive_updates) {
                        continue;
                    }
                    $this->addUniqueRecipient($recipients, $emailsSeen, $u->email, $u->name);
                }
                break;

            case 'subscribers':
                $alerts = JobAlert::where('is_active', true)->get();
                foreach ($alerts as $a) {
                    if ($a->user) {
                        $settings = $a->user->settings;
                        if ($settings && !$settings->receive_updates) {
                            continue;
                        }
                    }
                    $name = $a->user ? $a->user->name : 'Subscriber';
                    $this->addUniqueRecipient($recipients, $emailsSeen, $a->email, $name);
                }
                break;

            case 'scraped_companies':
                $companies = \App\Models\ScrapedCompany::whereNotNull('email')->get();
                foreach ($companies as $c) {
                    $this->addUniqueRecipient($recipients, $emailsSeen, $c->email, $c->name ?: 'Company');
                }
                break;

            case 'all':
            default:
                // Include candidates
                $candidates = User::where('account', 1)->whereNull('suspended_at')->get();
                foreach ($candidates as $u) {
                    $settings = $u->settings;
                    if ($settings && !$settings->receive_updates) {
                        continue;
                    }
                    $this->addUniqueRecipient($recipients, $emailsSeen, $u->email, $u->name);
                }
                // Include employers
                $employers = User::where('account', 2)->whereNull('suspended_at')->get();
                foreach ($employers as $u) {
                    $settings = $u->settings;
                    if ($settings && !$settings->receive_updates) {
                        continue;
                    }
                    $this->addUniqueRecipient($recipients, $emailsSeen, $u->email, $u->name);
                }
                // Include additional job alert subscribers
                $alerts = JobAlert::where('is_active', true)->get();
                foreach ($alerts as $a) {
                    if ($a->user) {
                        $settings = $a->user->settings;
                        if ($settings && !$settings->receive_updates) {
                            continue;
                        }
                    }
                    $name = $a->user ? $a->user->name : 'Subscriber';
                    $this->addUniqueRecipient($recipients, $emailsSeen, $a->email, $name);
                }
                break;
        }

        return $recipients;
    }

    protected function addUniqueRecipient(array &$recipients, array &$emailsSeen, string $email, string $name)
    {
        $normalizedEmail = strtolower(trim($email));
        if (empty($normalizedEmail) || isset($emailsSeen[$normalizedEmail])) {
            return;
        }
        $emailsSeen[$normalizedEmail] = true;
        $recipients[] = [
            'email' => $email,
            'name' => $name ?: 'Subscriber'
        ];
    }
}
