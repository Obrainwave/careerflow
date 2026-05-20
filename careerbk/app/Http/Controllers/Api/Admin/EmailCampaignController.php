<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\EmailCampaign;
use App\Models\JobAlert;
use App\Jobs\SendCampaignEmail;
use App\Services\BrevoService;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class EmailCampaignController extends Controller
{
    /**
     * Display a paginated listing of email campaigns.
     */
    public function index()
    {
        try {
            $campaigns = EmailCampaign::latest()->paginate(15);
            return response()->json($campaigns);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch campaigns.'], 500);
        }
    }

    /**
     * Store a newly created campaign.
     */
    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'subject' => 'required|string|max:255',
                'html_content' => 'required|string',
                'target_audience' => 'required|string|in:all,candidates,employers,subscribers',
                'format' => 'sometimes|required|string|in:html,text',
            ]);

            $campaign = EmailCampaign::create($validated);

            return response()->json($campaign, 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first(),
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to create campaign.'], 500);
        }
    }

    /**
     * Display the specified campaign.
     */
    public function show($id)
    {
        try {
            $campaign = EmailCampaign::with(['logs' => function ($q) {
                $q->latest()->limit(100); // return last 100 logs for review
            }])->findOrFail($id);

            return response()->json($campaign);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Campaign not found.'], 404);
        }
    }

    /**
     * Update the specified campaign.
     */
    public function update(Request $request, $id)
    {
        try {
            $campaign = EmailCampaign::findOrFail($id);

            if ($campaign->status === 'sending' || $campaign->status === 'sent') {
                return response()->json(['error' => 'Cannot update a campaign that is already sending or sent.'], 400);
            }

            $validated = $request->validate([
                'subject' => 'sometimes|required|string|max:255',
                'html_content' => 'sometimes|required|string',
                'target_audience' => 'sometimes|required|string|in:all,candidates,employers,subscribers',
                'format' => 'sometimes|required|string|in:html,text',
            ]);

            $campaign->update($validated);

            return response()->json($campaign);
        } catch (ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first(),
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update campaign.'], 500);
        }
    }

    /**
     * Remove the specified campaign.
     */
    public function destroy($id)
    {
        try {
            $campaign = EmailCampaign::findOrFail($id);
            $campaign->delete();

            return response()->json(null, 204);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete campaign.'], 500);
        }
    }

    /**
     * Dispatch the campaign background job.
     */
    public function sendCampaign($id)
    {
        try {
            $campaign = EmailCampaign::findOrFail($id);

            if ($campaign->status === 'sending' || $campaign->status === 'sent') {
                return response()->json(['error' => 'Campaign is already sending or has finished sending.'], 400);
            }

            // Dispatch as background queue job
            SendCampaignEmail::dispatch($campaign->id);

            // Set state to sending/queued
            $campaign->update(['status' => 'sending']);

            return response()->json([
                'status' => 'success',
                'message' => 'Campaign has been queued for delivery successfully.',
                'campaign' => $campaign
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to queue campaign.',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Send a quick test email immediately.
     */
    public function testSend(Request $request, BrevoService $brevo)
    {
        try {
            $request->validate([
                'email' => 'required|email',
                'subject' => 'required|string|max:255',
                'html_content' => 'required|string',
                'format' => 'sometimes|required|string|in:html,text',
            ]);

            $unsubscribeUrl = url("/api/marketing/unsubscribe?email=" . urlencode($request->email));
            
            $personalizedContent = str_replace(
                ['{{name}}', '{{unsubscribe_url}}', '{{subject}}'],
                ['Test Admin', $unsubscribeUrl, $request->subject],
                $request->html_content
            );

            $format = $request->input('format', 'text');
            if ($format === 'html') {
                $finalHtml = $personalizedContent;
            } else {
                // Wrap with existing Blade layout structure!
                $finalHtml = view('emails.campaign', [
                    'subject' => $request->subject,
                    'content' => $personalizedContent,
                    'unsubscribe_url' => $unsubscribeUrl
                ])->render();
            }

            // Send instantly
            $response = $brevo->sendEmail(
                $request->email,
                'Admin Tester',
                "[TEST] " . $request->subject,
                $finalHtml
            );

            if ($response->successful()) {
                return response()->json(['status' => 'success', 'message' => 'Test email sent successfully!']);
            }

            return response()->json([
                'error' => 'SMTP Dispatch failed.',
                'details' => $response->body()
            ], 400);
        } catch (ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first()
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to dispatch test email.',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Unsubscribe from marketing campaigns.
     */
    public function unsubscribe(Request $request)
    {
        $email = $request->query('email');
        if (!$email) {
            return response()->json(['error' => 'Email parameter is missing.'], 400);
        }

        // Deactivate all matching job alerts
        JobAlert::where('email', $email)->update(['is_active' => false]);

        return response()->json([
            'status' => 'success',
            'message' => 'You have been successfully unsubscribed from further marketing emails.'
        ]);
    }
}
