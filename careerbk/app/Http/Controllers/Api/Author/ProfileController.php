<?php

namespace App\Http\Controllers\Api\Author;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class ProfileController extends Controller
{
    public function show(Request $request)
    {
        try {
            $author = $request->user()->author()->with(['user', 'paymentInfo', 'wallet'])->firstOrFail();
            $author->is_profile_complete = $author->isProfileComplete();
            
            return response()->json(['data' => $author]);
        } catch (\Exception $e) {
            Log::error('Author/ProfileController@show failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load profile'], 500);
        }
    }

    public function update(Request $request)
    {
        try {
            $author = $request->user()->author;

            $data = $request->validate([
                'name' => 'required|string|max:255',
                'title' => 'required|string|max:255',
                'specialty' => 'required|string|max:255',
                'about' => 'required|string|max:2000',
                'social_media' => 'required|array|min:2',
                'social_media.*.platform' => 'required|string',
                'social_media.*.url' => 'required|url',
                'avatar' => 'nullable|image|mimes:webp,jpg,jpeg,png|max:2048',
            ]);

            if ($request->hasFile('avatar')) {
                $path = $request->file('avatar')->store('avatars', 'public');
                $data['avatar'] = '/storage/' . $path;
            }

            $author->update($data);
            
            return response()->json(['data' => $author->fresh(['user', 'paymentInfo', 'wallet'])]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['error' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (\Exception $e) {
            Log::error('Author/ProfileController@update failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to update profile'], 500);
        }
    }
}
