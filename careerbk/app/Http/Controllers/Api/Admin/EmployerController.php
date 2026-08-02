<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use App\Models\Company;
use App\Models\PricingPlan;
use App\Services\SubscriptionService;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use App\Mail\AdminCreatedEmployerMail;
use App\Models\Transaction;
use App\Services\CurrencyService;

class EmployerController extends Controller
{
    public function search(Request $request): \Illuminate\Http\JsonResponse
    {
        $q = $request->input('q', '');
        return response()->json(
            User::where('account', 2)
                ->where(fn($query) => $query
                    ->where('name', 'ilike', "%{$q}%")
                    ->orWhere('email', 'ilike', "%{$q}%"))
                ->select('id', 'name', 'email', 'avatar')
                ->with('company:id,user_id,name')
                ->limit(15)
                ->get()
        );
    }

    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        try {
            $baseQuery = User::where('account', 2);

            $total = (clone $baseQuery)->count();
            $verified = (clone $baseQuery)->whereNotNull('email_verified_at')->count();
            $notVerified = (clone $baseQuery)->whereNull('email_verified_at')->count();
            $withJobs = (clone $baseQuery)->whereHas('company.jobPostings')->count();

            $query = clone $baseQuery;

            if ($request->filled('q')) {
                $q = $request->q;
                $query->where(function ($qBuilder) use ($q) {
                    $qBuilder->where('name', 'ilike', "%{$q}%")
                        ->orWhere('email', 'ilike', "%{$q}%")
                        ->orWhereHas('company', function ($cQ) use ($q) {
                            $cQ->where('name', 'ilike', "%{$q}%");
                        });
                });
            }

            $query->with([
                'company' => function ($q) {
                    $q->withCount('jobPostings as total_jobs_count')
                        ->withCount([
                            'jobPostings as active_jobs_count' => function ($j) {
                                $j->where('status', 'approved')->where('is_active', true);
                            }
                        ])
                        ->withMax('jobPostings as last_date_posted', 'created_at')
                        ->with('activeSubscription.pricingPlan');
                },
                'settings'
            ]);

            $paginated = $query->orderByDesc('created_at')
                ->paginate($request->input('per_page', 15))
                ->toArray();

            $paginated['stats'] = [
                'total' => $total,
                'verified' => $verified,
                'not_verified' => $notVerified,
                'with_jobs' => $withJobs,
            ];

            return response()->json($paginated);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch employers', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'email' => ['required', 'email', Rule::unique('users')],
                'password' => 'required|string|min:8',
                'company_id' => 'nullable|exists:companies,id',
                'company_name' => 'required_without:company_id|nullable|string|max:255',
                'send_email' => 'nullable|boolean',
                'phone' => 'nullable|string|max:20',
                'website' => 'nullable|string|url|max:255',
                'currency' => 'nullable|string|size:3',
                'pricing_plan_id' => 'nullable|exists:pricing_plans,id',
                'duration_days' => 'nullable|integer|min:1',
            ]);

            if (!empty($validated['company_id'])) {
                $company = Company::findOrFail($validated['company_id']);
                if ($company->user_id !== null) {
                    throw ValidationException::withMessages(['company_id' => 'This company is already linked to another employer.']);
                }
            }

            DB::beginTransaction();

            $user = new User();
            $user->name = $validated['name'];
            $user->email = $validated['email'];
            $user->phone = $validated['phone'] ?? null;
            $user->account = 2; // Employer
            $user->password = Hash::make($validated['password']);
            $user->email_verified_at = now();
            $user->is_auto_generated = true;
            $user->save();

            $company = null;
            if (!empty($validated['company_id'])) {
                $company = Company::findOrFail($validated['company_id']);
                $company->user_id = $user->id;
                $company->save();
            } else {
                $slug = Str::slug($validated['company_name']) . '-' . random_int(111, 999) . $user->id;

                $company = Company::create([
                    'user_id' => $user->id,
                    'name' => $validated['company_name'],
                    'slug' => $slug,
                    'website' => $validated['website'] ?? null,
                    'contact_phone' => $validated['phone'] ?? null,
                    'contact_email' => $validated['email'],
                    'contact_person' => $validated['name']
                ]);
            }

            $user->settings()->create([
                'user_type' => 'employer',
                'currency' => $validated['currency'] ?? 'USD',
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

            if (!empty($validated['pricing_plan_id'])) {
                $plan = PricingPlan::find($validated['pricing_plan_id']);
                if ($plan) {
                    if (!empty($validated['duration_days'])) {
                        // Temporarily override duration for this assignment
                        $plan->duration_days = (int) $validated['duration_days'];
                    }
                    app(SubscriptionService::class)->activateSubscription($company, $plan, null);

                    $currency = $validated['currency'] ?? 'USD';
                    $amount = app(CurrencyService::class)->getPriceForModel($plan, $currency);

                    if ($amount > 0) {
                        Transaction::create([
                            'user_id' => $user->id,
                            'company_id' => $company->id,
                            'pricing_plan_id' => $plan->id,
                            'amount' => $amount,
                            'currency' => $currency,
                            'amount_ngn' => $currency === 'NGN' ? $amount : null,
                            'amount_usd' => $currency === 'USD' ? $amount : null,
                            'gateway' => 'offline',
                            'reference' => 'OFFLINE_' . Str::random(12),
                            'page_type' => 'subscription',
                            'status' => 'completed',
                            'metadata' => [
                                'type' => 'subscription',
                                'pricing_plan_id' => $plan->id,
                                'admin_created' => true,
                            ]
                        ]);
                    }
                }
            } else {
                app(SubscriptionService::class)->assignDefaultPlan($company);
            }

            DB::commit();

            if (!empty($validated['send_email'])) {
                try {
                    Mail::to($user->email)->send(new AdminCreatedEmployerMail($user, $company->name, $validated['password']));
                } catch (\Exception $e) {
                    Log::error("Failed to send AdminCreatedEmployerMail: " . $e->getMessage());
                }
            }

            return response()->json([
                'message' => 'Employer created successfully',
                'user' => $user->load(['company', 'settings'])
            ], 201);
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
            return response()->json(['error' => 'Failed to create employer', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, User $employer)
    {
        try {
            // Ensure we are updating an employer
            if ($employer->account !== 2) {
                return response()->json(['error' => 'User is not an employer'], 403);
            }

            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'email' => ['required', 'email', Rule::unique('users')->ignore($employer->id)],
                'password' => 'nullable|string|min:8',
                'company_name' => 'nullable|string|max:255',
                'phone' => 'nullable|string|max:20',
                'website' => 'nullable|string|url|max:255',
                'currency' => 'nullable|string|size:3',
                'pricing_plan_id' => 'nullable|exists:pricing_plans,id',
                'duration_days' => 'nullable|integer|min:1',
            ]);

            DB::beginTransaction();

            $employer->name = $validated['name'];
            $employer->email = $validated['email'];
            if (isset($validated['phone'])) {
                $employer->phone = $validated['phone'];
            }

            if (!empty($validated['password'])) {
                $employer->password = Hash::make($validated['password']);
            }
            $employer->save();

            if ($employer->company) {
                if (!empty($validated['company_name'])) {
                    $employer->company->name = $validated['company_name'];
                }
                if (array_key_exists('website', $validated)) {
                    $employer->company->website = $validated['website'];
                }
                if (array_key_exists('phone', $validated)) {
                    $employer->company->contact_phone = $validated['phone'];
                }
                $employer->company->save();

                if (!empty($validated['pricing_plan_id'])) {
                    $plan = PricingPlan::find($validated['pricing_plan_id']);
                    if ($plan) {
                        if (!empty($validated['duration_days'])) {
                            $plan->duration_days = (int) $validated['duration_days'];
                        }
                        app(SubscriptionService::class)->activateSubscription($employer->company, $plan, null);

                        $currency = $validated['currency'] ?? $employer->settings?->currency ?? 'USD';
                        $amount = app(CurrencyService::class)->getPriceForModel($plan, $currency);

                        if ($amount > 0) {
                            Transaction::create([
                                'user_id' => $employer->id,
                                'company_id' => $employer->company->id,
                                'pricing_plan_id' => $plan->id,
                                'amount' => $amount,
                                'currency' => $currency,
                                'amount_ngn' => $currency === 'NGN' ? $amount : null,
                                'amount_usd' => $currency === 'USD' ? $amount : null,
                                'gateway' => 'offline',
                                'reference' => 'OFFLINE_' . Str::random(12),
                                'page_type' => 'subscription',
                                'status' => 'completed',
                                'metadata' => [
                                    'type' => 'subscription',
                                    'pricing_plan_id' => $plan->id,
                                    'admin_created' => true,
                                ]
                            ]);
                        }
                    }
                }
            }

            if ($employer->settings && !empty($validated['currency'])) {
                $employer->settings->currency = $validated['currency'];
                $employer->settings->save();
            }

            DB::commit();

            return response()->json([
                'message' => 'Employer updated successfully',
                'user' => $employer->load(['company', 'settings'])
            ]);
        } catch (ValidationException $e) {
            DB::rollBack();
            return response()->json([
                'error' => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => 'Failed to update employer', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(User $employer)
    {
        try {
            if ($employer->account !== 2) {
                return response()->json(['error' => 'User is not an employer'], 403);
            }

            $employer->delete();

            return response()->json(['message' => 'Employer deleted successfully'], 204);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete employer', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Toggle verification status
     */
    public function toggleVerification(User $employer)
    {
        try {
            if ($employer->account !== 2) {
                return response()->json(['error' => 'User is not an employer'], 403);
            }

            if ($employer->email_verified_at) {
                $employer->email_verified_at = null;
            } else {
                /** @var \Illuminate\Support\Carbon $now */
                $now = now();
                $employer->email_verified_at = $now;
            }

            $employer->save();

            return response()->json([
                'message' => $employer->email_verified_at ? 'Employer verified' : 'Employer unverified',
                'user' => $employer
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to toggle verification', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Toggle suspension status
     */
    public function toggleSuspension(User $employer)
    {
        try {
            if ($employer->account !== 2) {
                return response()->json(['error' => 'User is not an employer'], 403);
            }

            if ($employer->suspended_at) {
                $employer->suspended_at = null;
            } else {
                /** @var \Illuminate\Support\Carbon $now */
                $now = now();
                $employer->suspended_at = $now;
            }

            $employer->save();

            return response()->json([
                'message' => $employer->suspended_at ? 'Employer suspended' : 'Employer unsuspended',
                'user' => $employer
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to toggle suspension', 'details' => $e->getMessage()], 500);
        }
    }
}
