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

            // Handle Profile Image (Avatar) upload
            if ($request->hasFile('avatar_file')) {
                $file = $request->file('avatar_file');
                
                // Delete old profile image if it exists and is local
                if ($user->avatar && str_starts_with($user->avatar, '/uploads/avatars/')) {
                    $oldPath = public_path($user->avatar);
                    if (file_exists($oldPath)) {
                        @unlink($oldPath);
                    }
                }

                $filename = 'avatar_' . $user->id . '_' . time() . '.' . $file->getClientOriginalExtension();
                $destinationPath = public_path('uploads/avatars');
                
                if (!file_exists($destinationPath)) {
                    mkdir($destinationPath, 0755, true);
                }

                $file->move($destinationPath, $filename);
                $user->avatar = '/uploads/avatars/' . $filename;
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

            return response()->json([
                'status' => 'success',
                'settings' => [
                    'receive_chats' => (bool) $settings->receive_chats,
                    'receive_updates' => (bool) $settings->receive_updates,
                    'receive_employer_emails' => (bool) ($prefs['receive_employer_emails'] ?? true),
                    'send_sponsor_emails' => (bool) ($prefs['send_sponsor_emails'] ?? true),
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
            ]);

            $prefs = $settings->preferences ?? [];
            $prefs['receive_employer_emails'] = (bool) $request->receive_employer_emails;
            $prefs['send_sponsor_emails'] = (bool) $request->send_sponsor_emails;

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
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update settings', 'details' => $e->getMessage()], 500);
        }
    }
}
