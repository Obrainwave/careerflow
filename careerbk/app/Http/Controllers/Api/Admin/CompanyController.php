<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use App\Mail\AdminCreatedEmployerMail;
use Illuminate\Http\JsonResponse;
use App\Services\SubscriptionService;

class CompanyController extends Controller
{
    public function search(Request $request): JsonResponse
    {
        $q = $request->input('q', '');
        return response()->json(
            Company::where('name', 'ilike', "%{$q}%")
                ->select('id', 'name', 'logo', 'website', 'user_id')
                ->limit(15)
                ->get()
        );
    }

    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = Company::with(['user:id,name,email'])->withCount('jobPostings');

        if ($request->filled('q')) {
            $q = $request->q;
            $query->where('name', 'ilike', "%{$q}%")
                ->orWhere('website', 'ilike', "%{$q}%");
        }

        return response()->json(
            $query->orderByDesc('created_at')
                ->paginate($request->input('per_page', 20))
        );
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        try {
            $rules = [
                'name' => 'required|string|max:255|unique:companies,name',
                'employer_id' => 'nullable|exists:users,id',
                'contact_person' => 'required_without:employer_id|nullable|string|max:255',
                'contact_email' => 'required_without:employer_id|nullable|email|max:255',
                'contact_phone' => 'nullable|string|max:255',
                'password' => 'nullable|string|min:8',
                'send_email' => 'nullable|boolean',
                'website' => 'nullable|url|max:255',
                'logo' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg,webp|max:2048',
                'address' => 'nullable|string|max:500',
                'description' => 'nullable|string',
            ];

            if (!$request->input('employer_id')) {
                // If creating a new user, the contact_email must be unique in users table
                $rules['contact_email'] .= '|unique:users,email';
            }

            $validated = $request->validate($rules);

            if (!empty($validated['employer_id'])) {
                $employer = User::findOrFail($validated['employer_id']);
                if ($employer->account !== 2) {
                    throw ValidationException::withMessages(['employer_id' => 'Selected user is not an employer.']);
                }
            }

            DB::beginTransaction();

            $userId = $validated['employer_id'] ?? null;
            $user = null;
            $generatedPassword = null;

            if (!$userId) {
                $generatedPassword = $validated['password'] ?? Str::random(12);
                $user = User::create([
                    'name' => $validated['contact_person'],
                    'email' => $validated['contact_email'],
                    'phone' => $validated['contact_phone'] ?? null,
                    'account' => 2,
                    'password' => Hash::make($generatedPassword),
                    'email_verified_at' => now(),
                    'is_auto_generated' => true,
                ]);
                $userId = $user->id;

                // Create user settings
                $user->settings()->create([
                    'user_type' => 'employer',
                    'currency' => 'USD',
                    'receive_chats' => true,
                    'receive_updates' => true,
                    'preferences' => [
                        'receive_employer_emails' => true,
                        'send_sponsor_emails' => true,
                        'show_image_in_comments' => true,
                        'weekly_job_updates_alert' => true,
                        'weekly_travel_updates_alert' => true,
                        'new_job_post_alert' => false,
                        'weekly_blog_updates_alert' => true,
                    ]
                ]);
            }

            $companyData = [
                'user_id' => $userId,
                'name' => $validated['name'],
                'slug' => Str::slug($validated['name']),
                'website' => $validated['website'] ?? null,
                'contact_person' => $validated['contact_person'] ?? $user->name,
                'contact_phone' => $validated['contact_phone'] ?? null,
                'contact_email' => $validated['contact_email'] ?? $user->email,
                'address' => $validated['address'] ?? null,
                'description' => $validated['description'] ?? null,
            ];

            if ($request->hasFile('logo')) {
                $path = $request->file('logo')->store('logos', 'public');
                if (!$path) {
                    throw new \Exception("Failed to upload logo image. Storage directory is not writable.");
                }
                $companyData['logo'] = Storage::url($path);
            }

            $company = Company::create($companyData);

            app(SubscriptionService::class)->assignDefaultPlan($company);

            DB::commit();

            if ($user && !empty($validated['send_email'])) {
                try {
                    Mail::to($user->email)->send(new AdminCreatedEmployerMail($user, $company->name, $generatedPassword));
                } catch (\Exception $e) {
                    \Illuminate\Support\Facades\Log::error("Failed to send AdminCreatedEmployerMail: " . $e->getMessage());
                }
            }

            return response()->json($company, 201);
        } catch (ValidationException $e) {
            if (DB::transactionLevel() > 0)
                DB::rollBack();
            return response()->json([
                'error' => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            if (DB::transactionLevel() > 0)
                DB::rollBack();
            return response()->json(['error' => 'Failed to create company', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Company $company)
    {
        try {
            $validated = $request->validate([
                'name' => 'sometimes|required|string|max:255|unique:companies,name,' . $company->id,
                'website' => 'nullable|url|max:255',
                'logo' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg,webp|max:2048',
                'contact_person' => 'nullable|string|max:255',
                'contact_phone' => 'nullable|string|max:255',
                'contact_email' => 'nullable|email|max:255',
                'address' => 'nullable|string|max:500',
                'description' => 'nullable|string',
            ]);

            if ($request->hasFile('logo')) {
                $path = $request->file('logo')->store('logos', 'public');
                if (!$path) {
                    throw new \Exception("Failed to upload logo image. Storage directory is not writable.");
                }
                $validated['logo'] = Storage::url($path);
            }

            if (isset($validated['name'])) {
                $validated['slug'] = Str::slug($validated['name']);
            }

            $company->update($validated);
            return response()->json($company);
        } catch (ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update company', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Company $company)
    {
        try {
            $company->delete();
            return response()->json(null, 204);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete company'], 500);
        }
    }
}
