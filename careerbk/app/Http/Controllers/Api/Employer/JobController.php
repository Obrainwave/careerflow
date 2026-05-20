<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\JobPosting;
use App\Models\Company;
use App\Models\JobApplication;
use App\Services\SubscriptionService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Log;

class JobController extends Controller
{
    /**
     * List jobs for the employer's companies.
     */
    public function index(Request $request)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            
            $query = JobPosting::whereIn('company_id', $companyIds)
                ->with(['category', 'company', 'activePromotions.promotionPackage'])
                ->withCount('applications');

            if ($request->has('q')) {
                $search = $request->q;
                $query->where(function($q) use ($search) {
                    $q->where('title', 'LIKE', "%{$search}%")
                      ->orWhere('id', 'LIKE', "%{$search}%");
                });
            }

            if ($request->has('category_id')) {
                $query->where('category_id', $request->category_id);
            }

            if ($request->filled('status')) {
                $query->where('status', $request->status);
            }

            $jobs = $query->latest()->paginate(15);

            return response()->json($jobs);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage() ?? 'Failed to fetch jobs'], 500);
        }
    }

    /**
     * Store a new job posting.
     */
    public function store(Request $request)
    {
        try {
            $request->validate([
                'category_id' => 'required|exists:categories,id',
                'title' => 'required|string|max:255',
                'description' => 'required|string',
                'location' => 'nullable|string',
                'type' => 'nullable|string',
                'application_type' => 'nullable|string|in:internal,external',
                'external_url' => 'nullable|url',
                'salary_metadata' => 'nullable|array',
            ], [
                'category_id.required' => 'The category field is required.',
                'category_id.exists'   => 'The selected category is invalid.',
            ]);

            // Strictly pick the user's company from the backend
            $company = Company::where('user_id', $request->user()->id)->first();
            
            if (!$company) {
                return response()->json(['error' => 'No business profile found. Please create a company first.'], 403);
            }

            // Enforce Subscription Job Posting Limit
            $subscriptionService = app(SubscriptionService::class);
            if (!$subscriptionService->checkJobPostingLimit($company)) {
                $limit = $subscriptionService->getLimit($company, 'max_job_posts');
                return response()->json([
                    'error' => "You have reached your subscription plan limit of {$limit} job postings. Please upgrade your pricing plan to list more jobs."
                ], 403);
            }

            $instantJobPosting = $subscriptionService->hasFeature($company, 'instant_job_posting');

            $job = JobPosting::create([
                'company_id' => $company->id,
                'category_id' => $request->category_id,
                'title' => $request->title,
                'slug' => Str::slug($request->title) . '-' . Str::random(5),
                'description' => $request->description,
                'location' => $request->location,
                'type' => $request->type,
                'application_type' => $request->application_type ?? 'internal',
                'external_url' => $request->external_url,
                'salary_metadata' => $request->salary_metadata,
                'is_active' => $instantJobPosting, // Auto-approve if subscription plan has instant_job_posting
                'status' => $instantJobPosting ? 'approved' : 'pending',
            ]);

            return response()->json($job, 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => $e->validator->errors()->first(),
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to post job listing', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Display the specified job.
     */
    public function show(Request $request, $id)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            
            $job = JobPosting::whereIn('company_id', $companyIds)
                ->with(['category', 'company', 'activePromotions.promotionPackage'])
                ->findOrFail($id);

            return response()->json($job);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Job not found'], 404);
        }
    }

    /**
     * Update the specified job.
     */
    public function update(Request $request, $id)
    {
        try {
            // Log::info($request->all());
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            $job = JobPosting::whereIn('company_id', $companyIds)->findOrFail($id);

            $request->validate([
                'category_id' => 'sometimes|exists:categories,id',
                'title' => 'sometimes|string|max:255',
                'description' => 'sometimes|string',
                'location' => 'nullable|string',
                'type' => 'nullable|string',
                'application_type' => 'nullable|string|in:internal,external',
                'external_url' => 'nullable|url',
                'salary_metadata' => 'nullable|array',
                'is_active' => 'sometimes|boolean',
            ], [
                'category_id.exists' => 'The selected category is invalid.',
            ]);

            // We explicitly EXCLUDE company_id from updates to prevent company-switching attacks
            $job->update($request->only([
                'category_id', 
                'title', 
                'description', 
                'location', 
                'type', 
                'application_type', 
                'external_url', 
                'salary_metadata',
                'is_active'
            ]));

            return response()->json($job);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update job', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * Remove the specified job.
     */
    public function destroy(Request $request, $id)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            $job = JobPosting::whereIn('company_id', $companyIds)->findOrFail($id);

            $job->delete();

            return response()->json(null, 24);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete job'], 500);
        }
    }
}
