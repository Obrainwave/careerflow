<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\SocialAccount;
use App\Models\SocialPost;
use App\Jobs\PublishSocialPostJob;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Http;
use Carbon\Carbon;

class SocialMediaController extends Controller
{
    public function getAccounts()
    {
        return response()->json([
            'data' => SocialAccount::all()
        ]);
    }

    public function getLinkedinConfig(Request $request)
    {
        return response()->json([
            'client_id' => config('services.linkedin.client_id')
        ]);
    }

    public function handleLinkedinCallback(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'code' => 'required|string',
            'redirect_uri' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['error' => $validator->errors()->first()], 422);
        }

        $clientId = config('services.linkedin.client_id');
        $clientSecret = config('services.linkedin.client_secret');

        if (!$clientId || !$clientSecret) {
            return response()->json(['error' => 'LINKEDIN_CLIENT_ID or LINKEDIN_CLIENT_SECRET is not configured.'], 500);
        }

        $response = Http::asForm()->post('https://www.linkedin.com/oauth/v2/accessToken', [
            'grant_type' => 'authorization_code',
            'code' => $request->code,
            'redirect_uri' => $request->redirect_uri,
            'client_id' => $clientId,
            'client_secret' => $clientSecret,
        ]);

        if ($response->failed()) {
            return response()->json([
                'error' => 'Failed to exchange LinkedIn code for token',
                'details' => $response->json()
            ], 400);
        }

        $data = $response->json();
        $accessToken = $data['access_token'];
        $expiresIn = $data['expires_in'] ?? 5184000; // default 60 days

        $account = SocialAccount::updateOrCreate(
            ['platform' => 'linkedin'],
            [
                'access_token' => $accessToken,
                'expires_at' => Carbon::now()->addSeconds($expiresIn)
            ]
        );

        return response()->json([
            'message' => 'LinkedIn connected successfully.',
            'data' => $account
        ]);
    }

    public function saveToken(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'platform' => 'required|string',
            'token' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['error' => $validator->errors()->first()], 422);
        }

        $platform = $request->platform;
        $shortLivedToken = $request->token;

        if ($platform === 'facebook') {
            $appId = config('services.facebook.app_id');
            $appSecret = config('services.facebook.app_secret');

            if (!$appId || !$appSecret) {
                return response()->json(['error' => 'FACEBOOK_APP_ID or FACEBOOK_APP_SECRET is not configured in .env'], 500);
            }

            // Exchange for long-lived token
            $response = Http::get("https://graph.facebook.com/v19.0/oauth/access_token", [
                'grant_type' => 'fb_exchange_token',
                'client_id' => $appId,
                'client_secret' => $appSecret,
                'fb_exchange_token' => $shortLivedToken
            ]);

            if ($response->failed()) {
                $error = $response->json();
                return response()->json([
                    'error' => 'Failed to exchange Facebook token',
                    'details' => $error
                ], 400);
            }

            $data = $response->json();
            $longLivedToken = $data['access_token'];
            $expiresInSeconds = $data['expires_in'] ?? (60 * 24 * 60 * 60); // default to 60 days if missing

            $account = SocialAccount::updateOrCreate(
                ['platform' => 'facebook'],
                [
                    'access_token' => $longLivedToken,
                    'expires_at' => Carbon::now()->addSeconds($expiresInSeconds)
                ]
            );

            return response()->json([
                'message' => 'Facebook token saved and exchanged successfully.',
                'data' => $account
            ]);
        }

        return response()->json(['error' => 'Unsupported platform for token exchange'], 400);
    }

    public function syncAccounts(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'platform' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['error' => $validator->errors()->first()], 422);
        }

        $platform = $request->platform;

        if ($platform === 'facebook') {
            $account = SocialAccount::where('platform', 'facebook')->first();

            if (!$account || !$account->access_token) {
                return response()->json(['error' => 'No User Access Token found. Please save your token first.'], 400);
            }

            $response = Http::get("https://graph.facebook.com/v19.0/me/accounts", [
                'access_token' => $account->access_token
            ]);

            if ($response->failed()) {
                $error = $response->json();
                return response()->json([
                    'error' => 'Failed to fetch Facebook pages',
                    'details' => $error
                ], 400);
            }

            $pagesData = $response->json()['data'] ?? [];

            // Format to store only what we need
            $formattedPages = array_map(function ($page) {
                return [
                    'id' => $page['id'],
                    'name' => $page['name'],
                    'access_token' => $page['access_token']
                ];
            }, $pagesData);

            $account->update([
                'pages_data' => $formattedPages
            ]);

            return response()->json([
                'message' => 'Facebook pages synced successfully.',
                'data' => $account
            ]);
        } elseif ($platform === 'linkedin') {
            $account = SocialAccount::where('platform', 'linkedin')->first();

            if (!$account || !$account->access_token) {
                return response()->json(['error' => 'No LinkedIn Access Token found. Please connect your account first.'], 400);
            }

            // LinkedIn endpoint for organization ACLs
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $account->access_token,
                'LinkedIn-Version' => '202312', // Use a recent version
            ])->get("https://api.linkedin.com/v2/organizationAcls", [
                        'q' => 'roleAssignee',
                        'role' => 'ADMINISTRATOR',
                        'state' => 'APPROVED'
                    ]);

            if ($response->failed()) {
                return response()->json([
                    'error' => 'Failed to fetch LinkedIn organizations',
                    'details' => $response->json()
                ], 400);
            }

            $elements = $response->json()['elements'] ?? [];
            $formattedPages = [];

            foreach ($elements as $element) {
                $orgUrn = $element['organization']; // e.g. urn:li:organization:1234

                // Extract just the ID to fetch details
                $parts = explode(':', $orgUrn);
                $orgId = end($parts);

                // Fetch org details to get the name
                $orgResponse = Http::withHeaders([
                    'Authorization' => 'Bearer ' . $account->access_token,
                    'LinkedIn-Version' => '202312'
                ])->get("https://api.linkedin.com/v2/organizations/{$orgId}");

                $orgName = $orgResponse->successful() ? ($orgResponse->json()['localizedName'] ?? $orgUrn) : $orgUrn;

                $formattedPages[] = [
                    'id' => $orgUrn, // Store the full URN as the ID for easy posting
                    'name' => $orgName,
                    'access_token' => $account->access_token // Same token
                ];
            }

            $account->update([
                'pages_data' => $formattedPages
            ]);

            return response()->json([
                'message' => 'LinkedIn accounts synced successfully.',
                'data' => $account
            ]);
        }

        return response()->json(['error' => 'Unsupported platform'], 400);
    }

    public function share(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'entity_type' => 'required|string',
            'entity_id' => 'required|integer',
            'platforms' => 'required|string',
            'content' => 'required|string',
            'image' => 'nullable',
            'scheduled_at' => 'nullable|date',
        ]);

        if ($validator->fails()) {
            return response()->json(['error' => $validator->errors()->first()], 422);
        }

        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('social_posts', 'public');
            $imagePath = Storage::url($imagePath);
        } elseif (is_string($request->image)) {
            $imagePath = $request->image;
        }

        $platformsArray = json_decode($request->platforms, true);

        $content = $request->input('content');
        $includeUrl = filter_var($request->input('include_url', 'true'), FILTER_VALIDATE_BOOLEAN);

        if ($includeUrl) {
            $entityClass = $request->entity_type;
            if (class_exists($entityClass)) {
                $entity = $entityClass::find($request->entity_id);
                if ($entity && $entity->slug) {
                    $frontendUrl = env('FRONTEND_URL', 'https://zuqolab.com');
                    $postUrl = null;
                    if ($entityClass === 'App\Models\BlogPost') {
                        $postUrl = rtrim($frontendUrl, '/') . '/blog/' . $entity->slug;
                    } elseif ($entityClass === 'App\Models\JobPosting') {
                        $postUrl = rtrim($frontendUrl, '/') . '/jobs/' . $entity->slug;
                    } elseif ($entityClass === 'App\Models\Destination') {
                        $postUrl = rtrim($frontendUrl, '/') . '/travel/' . $entity->slug;
                    } elseif ($entityClass === 'App\Models\InterviewPack') {
                        $postUrl = rtrim($frontendUrl, '/') . '/interviews/' . $entity->slug;
                    }

                    if ($postUrl) {
                        $content .= "\n\nRead more: " . $postUrl;
                    }
                }
            }
        }

        $socialPost = SocialPost::create([
            'entity_type' => $request->entity_type,
            'entity_id' => $request->entity_id,
            'platforms' => $platformsArray,
            'content' => $content,
            'image' => $imagePath,
            'scheduled_at' => $request->scheduled_at,
            'status' => 'pending'
        ]);

        if (!$request->scheduled_at || Carbon::parse($request->scheduled_at)->isPast()) {
            PublishSocialPostJob::dispatch($socialPost);
            $socialPost->update(['status' => 'processing']);
        }

        return response()->json([
            'message' => 'Post ' . ($request->scheduled_at ? 'scheduled' : 'published') . ' successfully.',
            'data' => $socialPost
        ]);
    }

    public function deleteSchedule($id)
    {
        $post = SocialPost::find($id);

        if (!$post) {
            return response()->json(['error' => 'Scheduled post not found'], 404);
        }

        if ($post->status !== 'pending' && $post->status !== 'processing') {
            return response()->json(['error' => 'Cannot delete a post that is already published or failed'], 400);
        }

        $post->delete();

        return response()->json(['message' => 'Scheduled post removed successfully']);
    }

    public function aiRewrite(Request $request, \App\Services\AiService $ai)
    {
        try {
            $request->validate([
                'content' => 'required|string',
                'prompt' => 'nullable|string',
            ]);

            $customPrompt = $request->input('prompt', '');

            // Build the strict prompt
            $systemPrompt = "Rewrite the following content into a highly engaging, professional social media post. ";

            if ($customPrompt) {
                $systemPrompt .= "Follow these specific instructions: {$customPrompt}. ";
            } else {
                $systemPrompt .= "The tone must be authentic, authoritative, and concise. Do NOT use cliché or exaggerated openers like 'Exciting opportunity', 'Dream job alert', or 'Your next big move'. Instead, start with a strong, professional hook that highlights the most important details immediately. Focus on clarity and real value. ";
            }

            $systemPrompt .= "At the bottom of the post, you MUST include 5 to 8 highly relevant and popular hashtags. Ensure EVERY hashtag strictly begins with the '#' symbol (e.g., #Career #TechJobs). Finally, you MUST append the exact phrase 'Kindly follow us to see more updates from us.' as the very last line. Keep the entire response strictly under 3000 characters. DO NOT use markdown formatting (like ** or markdown headers), return plain text only with well-formatted line breaks and spacing for readability.";

            $rewritten = $ai->rewriteContent($request->input('content'), $systemPrompt);

            if (!$rewritten) {
                return response()->json(['error' => 'AI rewriting failed'], 500);
            }

            // Clean any stray HTML just in case
            $cleaned = strip_tags($rewritten);

            return response()->json(['content' => $cleaned]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Admin\SocialMediaController@aiRewrite failed: ' . $e->getMessage());
            return response()->json(['error' => 'AI service unavailable'], 500);
        }
    }
}
