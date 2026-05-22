<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\SocialAccount;
use App\Models\SocialPost;
use App\Jobs\PublishSocialPostJob;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Carbon\Carbon;

class SocialMediaController extends Controller {
    public function getAccounts() {
        return response()->json([
            'data' => SocialAccount::all()
        ]);
    }

    public function syncAccounts(Request $request) {
        $validator = Validator::make($request->all(), [
            'platform' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['error' => $validator->errors()->first()], 422);
        }

        $platform = $request->platform;
        $mockPages = [];
        
        if ($platform === 'facebook') {
            $mockPages = [
                ['id' => 'fb_page_1', 'name' => 'Main Facebook Page'],
                ['id' => 'fb_group_1', 'name' => 'Community Group']
            ];
        } elseif ($platform === 'linkedin') {
            $mockPages = [
                ['id' => 'li_org_1', 'name' => 'Corporate LinkedIn Page']
            ];
        }

        $account = SocialAccount::updateOrCreate(
            ['platform' => $platform],
            ['pages_data' => $mockPages]
        );

        return response()->json([
            'message' => ucfirst($platform) . ' accounts synced successfully.',
            'data' => $account
        ]);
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
