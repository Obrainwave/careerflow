<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Storage;

class CompanyController extends Controller
{
    /**
     * List companies owned by the employer.
     */
    public function index(Request $request)
    {
        try {
            $companies = Company::where('user_id', $request->user()->id)->get();
            return response()->json($companies);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch companies'], 500);
        }
    }

    /**
     * Store a new company.
     */
    public function store(Request $request)
    {
        try {
            $request->validate([
                'name' => 'required|string|max:255',
                'website' => 'nullable|url',
                'logo' => 'nullable|string',
            ]);

            $company = Company::create([
                'user_id' => $request->user()->id,
                'name' => $request->name,
                'slug' => Str::slug($request->name),
                'website' => $request->website,
                'logo' => $request->logo,
            ]);

            return response()->json($company, 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to create company', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Get the active company profile and settings.
     */
    public function profile(Request $request)
    {
        try {
            $company = Company::where('user_id', $request->user()->id)->first();
            
            // Auto-create basic company skeleton if none exists, so they don't hit 404 blockages
            if (!$company) {
                $company = Company::create([
                    'user_id' => $request->user()->id,
                    'name' => $request->user()->name . ' Org',
                    'slug' => Str::slug($request->user()->name . '-' . time()),
                    'website' => null,
                    'logo' => null,
                ]);
            }

            // Load settings dynamically
            $settings = $request->user()->settings;
            $prefs = $settings->preferences ?? [];

            return response()->json([
                'company' => $company,
                'settings' => [
                    'currency' => $settings->currency,
                    'receive_chats' => $settings->receive_chats,
                    'receive_updates' => $settings->receive_updates,
                    'preferences' => [
                        'show_image_in_comments' => $prefs['show_image_in_comments'] ?? true,
                        'weekly_blog_updates_alert' => $prefs['weekly_blog_updates_alert'] ?? true,
                    ],
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch settings profile', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Update company details and user settings.
     */
    public function updateProfile(Request $request)
    {
        try {
            $request->validate([
                'name' => 'required|string|max:255',
                'website' => 'nullable|url',
                'logo' => 'nullable|string',
                'logo_file' => 'nullable|file|image|max:5120', // Up to 5MB image
                'contact_person' => 'nullable|string|max:255',
                'contact_phone' => 'nullable|string|max:20',
                'contact_email' => 'nullable|email|max:255',
                'address' => 'nullable|string|max:500',
                'description' => 'nullable|string|max:2000',
                
                // Settings
                'currency' => 'required|string|in:NGN,USD',
                'receive_chats' => 'required|string|in:true,false,1,0',
                'receive_updates' => 'required|string|in:true,false,1,0',
                'weekly_blog_updates_alert' => 'nullable|string|in:true,false,1,0',
            ]);

            // Handle file upload if present
            $logoUrl = $request->logo;
            if ($request->hasFile('logo_file')) {
                $file = $request->file('logo_file');
                $filename = 'logo_' . time() . '_' . Str::random(8) . '.' . $file->getClientOriginalExtension();
                $path = $file->storeAs('uploads/logos', $filename, 'public');
                if ($path) {
                    $logoUrl = Storage::url($path);
                } else {
                    \Log::error("Failed to store file! Check storage permissions.");
                    throw new \Exception("Failed to upload logo image. Storage directory is not writable.");
                }
            }

            // Parse boolean checkboxes/toggles from request (since multipart form-data sends strings)
            $receiveChats = filter_var($request->receive_chats, FILTER_VALIDATE_BOOLEAN);
            $receiveUpdates = filter_var($request->receive_updates, FILTER_VALIDATE_BOOLEAN);

            // Find or create company
            $company = Company::where('user_id', $request->user()->id)->first();
            if (!$company) {
                $company = Company::create([
                    'user_id' => $request->user()->id,
                    'name' => $request->name,
                    'slug' => Str::slug($request->name),
                    'website' => $request->website,
                    'logo' => $logoUrl,
                ]);
            } else {
                $company->update([
                    'name' => $request->name,
                    'website' => $request->website,
                    'logo' => $logoUrl,
                    'contact_person' => $request->contact_person,
                    'contact_phone' => $request->contact_phone,
                    'contact_email' => $request->contact_email,
                    'address' => $request->address,
                    'description' => $request->description,
                ]);
            }

            // Update user settings
            $settings = $request->user()->settings;
            $prefs = $settings->preferences ?? [];
            if ($request->has('weekly_blog_updates_alert')) {
                $prefs['weekly_blog_updates_alert'] = filter_var($request->weekly_blog_updates_alert, FILTER_VALIDATE_BOOLEAN);
            } elseif (!isset($prefs['weekly_blog_updates_alert'])) {
                $prefs['weekly_blog_updates_alert'] = true;
            }
            $settings->update([
                'currency' => $request->currency,
                'receive_chats' => $receiveChats,
                'receive_updates' => $receiveUpdates,
                'preferences' => $prefs,
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Profile settings updated successfully.',
                'company' => $company,
                'settings' => [
                    'currency' => $settings->currency,
                    'receive_chats' => $settings->receive_chats,
                    'receive_updates' => $settings->receive_updates,
                    'preferences' => [
                        'show_image_in_comments' => $prefs['show_image_in_comments'] ?? true,
                        'weekly_blog_updates_alert' => $prefs['weekly_blog_updates_alert'] ?? true,
                    ],
                ]
            ]);

        } catch (ValidationException $e) {
            return response()->json([
                'error'  => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update settings profile', 'details' => $e->getMessage()], 500);
        }
    }
}
