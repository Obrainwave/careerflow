<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;

class ProfileController extends Controller
{
    /**
     * Update the currently authenticated user's profile details.
     */
    public function update(Request $request)
    {
        try {
            $user = $request->user();

            $request->validate([
                'name' => 'required|string|max:255',
                'phone' => 'nullable|string|max:20',
                'website' => ['nullable', 'url', 'regex:~^https?://[\w\-]+(\.[\w\-]+)+[/#?]?.*$~i', 'max:255'],
                'location' => 'nullable|string|max:255', // mapped as Address
                'avatar_file' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:2048',
            ], [
                'website.regex' => 'The website must be a valid URL with a domain extension (e.g., .com).'
            ]);

            $user->name = $request->name;
            $user->phone = $request->phone;
            $user->website = $request->website;
            $user->location = $request->location;

            // Handle Profile Image (Avatar) upload using storage disk (public)
            if ($request->hasFile('avatar_file')) {
                $file = $request->file('avatar_file');

                // Delete old profile image if it exists (support legacy public/uploads and storage urls)
                if ($user->avatar) {
                    // legacy path stored as '/uploads/avatars/...' served from public
                    if (str_starts_with($user->avatar, '/uploads/avatars/')) {
                        $oldPath = public_path($user->avatar);
                        if (file_exists($oldPath)) {
                            @unlink($oldPath);
                        }
                    }

                    // storage url pattern '/storage/...', delete from public disk
                    if (str_contains($user->avatar, '/storage/')) {
                        $relative = preg_replace('#^/storage/#', '', $user->avatar);
                        \Illuminate\Support\Facades\Storage::disk('public')->delete($relative);
                    }
                }

                $filename = 'avatar_' . $user->id . '_' . time() . '.' . $file->getClientOriginalExtension();

                // store on the public disk under 'avatars' directory
                $path = $file->storeAs('avatars', $filename, 'public');
                if (!$path) {
                    throw new \Exception('Failed to store avatar. Storage directory may not be writable.');
                }

                // Save a publicly accessible URL in the user record (consistent with other controllers)
                $user->avatar = \Illuminate\Support\Facades\Storage::url($path);
            }

            $user->save();

            return response()->json([
                'status' => 'success',
                'message' => 'Profile updated successfully!',
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'website' => $user->website,
                    'location' => $user->location,
                    'avatar' => $user->avatar,
                ]
            ]);

        } catch (ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Profile update failed: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'An error occurred while updating profile.'
            ], 500);
        }
    }

    /**
     * Securely change the user's password.
     */
    public function changePassword(Request $request)
    {
        try {
            $user = $request->user();

            $request->validate([
                'current_password' => 'required|string',
                'password' => [
                    'required',
                    'string',
                    'min:8',
                    'confirmed',
                    'regex:/[a-z]/',      // at least one lowercase letter
                    'regex:/[A-Z]/',      // at least one uppercase letter
                    'regex:/[0-9]/',      // at least one number
                ],
            ], [
                'password.regex' => 'Password must contain at least one uppercase letter, one lowercase letter, and one number.',
            ]);

            // Verify current password
            if (!Hash::check($request->current_password, $user->password)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'The provided current password does not match our records.'
                ], 422);
            }

            // Update user password
            $user->password = Hash::make($request->password);
            $user->save();

            return response()->json([
                'status' => 'success',
                'message' => 'Password changed successfully!'
            ]);

        } catch (ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Password change failed: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'An error occurred while changing password.'
            ], 500);
        }
    }

    /**
     * Get user settings (for candidate or employer).
     */
    public function getSettings(Request $request)
    {
        try {
            $user = $request->user();
            $settings = $user->settings; // triggers auto-creation with defaults!
            
            // Ensure preferences has our default keys if empty
            $prefs = $settings->preferences ?? [];
            if (!isset($prefs['receive_employer_emails'])) {
                $prefs['receive_employer_emails'] = true;
            }
            if (!isset($prefs['send_sponsor_emails'])) {
                $prefs['send_sponsor_emails'] = true;
            }
            if (!isset($prefs['weekly_job_updates_alert'])) {
                $prefs['weekly_job_updates_alert'] = true;
            }
            if (!isset($prefs['weekly_travel_updates_alert'])) {
                $prefs['weekly_travel_updates_alert'] = true;
            }
            if (!isset($prefs['new_job_post_alert'])) {
                $prefs['new_job_post_alert'] = false;
            }
            if (!isset($prefs['weekly_blog_updates_alert'])) {
                $prefs['weekly_blog_updates_alert'] = true;
            }

            return response()->json([
                'status' => 'success',
                'settings' => [
                    'receive_chats' => (bool) $settings->receive_chats,
                    'receive_updates' => (bool) $settings->receive_updates,
                    'receive_employer_emails' => (bool) ($prefs['receive_employer_emails'] ?? true),
                    'send_sponsor_emails' => (bool) ($prefs['send_sponsor_emails'] ?? true),
                    'weekly_job_updates_alert' => (bool) ($prefs['weekly_job_updates_alert'] ?? true),
                    'weekly_travel_updates_alert' => (bool) ($prefs['weekly_travel_updates_alert'] ?? true),
                    'new_job_post_alert' => (bool) ($prefs['new_job_post_alert'] ?? false),
                    'weekly_blog_updates_alert' => (bool) ($prefs['weekly_blog_updates_alert'] ?? true),
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch settings', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Update user settings.
     */
    public function updateSettings(Request $request)
    {
        try {
            $user = $request->user();
            $settings = $user->settings;

            $request->validate([
                'receive_chats' => 'required|boolean',
                'receive_updates' => 'required|boolean',
                'receive_employer_emails' => 'required|boolean',
                'send_sponsor_emails' => 'required|boolean',
                'weekly_job_updates_alert' => 'required|boolean',
                'weekly_travel_updates_alert' => 'required|boolean',
                'new_job_post_alert' => 'required|boolean',
                'weekly_blog_updates_alert' => 'required|boolean',
            ]);

            $prefs = $settings->preferences ?? [];
            $prefs['receive_employer_emails'] = (bool) $request->receive_employer_emails;
            $prefs['send_sponsor_emails'] = (bool) $request->send_sponsor_emails;
            $prefs['weekly_job_updates_alert'] = (bool) $request->weekly_job_updates_alert;
            $prefs['weekly_travel_updates_alert'] = (bool) $request->weekly_travel_updates_alert;
            $prefs['new_job_post_alert'] = (bool) $request->new_job_post_alert;
            $prefs['weekly_blog_updates_alert'] = (bool) $request->weekly_blog_updates_alert;

            $settings->update([
                'receive_chats' => (bool) $request->receive_chats,
                'receive_updates' => (bool) $request->receive_updates,
                'preferences' => $prefs,
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Settings updated successfully!',
                'settings' => [
                    'receive_chats' => (bool) $settings->receive_chats,
                    'receive_updates' => (bool) $settings->receive_updates,
                    'receive_employer_emails' => (bool) ($prefs['receive_employer_emails']),
                    'send_sponsor_emails' => (bool) ($prefs['send_sponsor_emails']),
                    'weekly_job_updates_alert' => (bool) ($prefs['weekly_job_updates_alert']),
                    'weekly_travel_updates_alert' => (bool) ($prefs['weekly_travel_updates_alert']),
                    'new_job_post_alert' => (bool) ($prefs['new_job_post_alert']),
                    'weekly_blog_updates_alert' => (bool) ($prefs['weekly_blog_updates_alert']),
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update settings', 'details' => $e->getMessage()], 500);
        }
    }
}
