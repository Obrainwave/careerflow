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

class SocialMediaController extends Controller {
    public function getAccounts() {
        return response()->json([
            'data' => SocialAccount::all()
        ]);
    }

    public function saveToken(Request $request) {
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
            $appId = env('FACEBOOK_APP_ID');
            $appSecret = env('FACEBOOK_APP_SECRET');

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

    public function syncAccounts(Request $request) {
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
            $formattedPages = array_map(function($page) {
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
            $mockPages = [
                ['id' => 'li_org_1', 'name' => 'Corporate LinkedIn Page']
            ];
            
            $account = SocialAccount::updateOrCreate(
                ['platform' => 'linkedin'],
                ['pages_data' => $mockPages]
            );

            return response()->json([
                'message' => 'LinkedIn accounts synced successfully.',
                'data' => $account
            ]);
        }

        return response()->json(['error' => 'Unsupported platform'], 400);
    }

    public function share(Request $request) {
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

        $socialPost = SocialPost::create([
            'entity_type' => $request->entity_type,
            'entity_id' => $request->entity_id,
            'platforms' => $platformsArray,
            'content' => $request->content,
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
}
