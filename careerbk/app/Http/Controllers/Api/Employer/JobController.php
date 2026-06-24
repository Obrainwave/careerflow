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
                ->with(['category', 'company', 'activePromotions.promotionPackage', 'pipeline.stages'])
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
                'location' => 'required|string|in:remote,on-site,hybrid',
                'type' => 'nullable|string',
                'application_type' => 'nullable|string|in:internal,external',
                'external_url' => 'nullable|url',
                'salary_metadata' => 'nullable|array',
                'pipeline_id' => 'nullable|required_if:application_type,internal|exists:recruitment_pipelines,id',
                'resume_required' => 'nullable|boolean',
                'country_id' => 'nullable|exists:countries,id',
                'state_id' => 'nullable|exists:states,id',
                'city_id' => 'nullable|exists:cities,id',
                'is_active' => 'nullable|boolean',
                'ai_scoring_enabled' => 'nullable|boolean',
                'keyword_scoring_enabled' => 'nullable|boolean',
            ], [
                'pipeline_id.required_if' => 'The pipeline is required.',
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
                'resume_required' => $request->boolean('resume_required', true),
                'country_id' => $request->country_id,
                'state_id' => $request->state_id,
                'city_id' => $request->city_id,
                'pipeline_id' => $request->pipeline_id,
                'is_active' => $request->boolean('is_active', true),
                'ai_scoring_enabled' => $request->boolean('ai_scoring_enabled', false),
                'keyword_scoring_enabled' => $request->boolean('keyword_scoring_enabled', false),
                'status' => $instantJobPosting ? 'approved' : 'pending',
            ]);

            // Increment the feature usage explicitly to permanently record consumption
            $subscriptionService->incrementFeatureUsage($company, 'max_job_posts');

            if ($job->status === 'pending') {
                $adminEmail = \App\Models\Setting::get('notification_email') ?? 'admin@zuqolab.com';
                \Illuminate\Support\Facades\Mail::to($adminEmail)->queue(new \App\Mail\AdminJobAlertMail($job, $company));
            }

            if ($request->application_type !== 'external' && $request->pipeline_id) {
                $template = \App\Models\RecruitmentPipeline::findOrFail($request->pipeline_id);
                app(\App\Services\PipelineService::class)->applyTemplate($job, $template);
            }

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
                ->with(['category', 'company', 'activePromotions.promotionPackage', 'pipeline.stages'])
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
                'description' => 'required|string',
                'location' => 'required|string|in:remote,on-site,hybrid',
                'type' => 'nullable|string',
                'application_type' => 'nullable|string|in:internal,external',
                'external_url' => 'nullable|url',
                'salary_metadata' => 'nullable|array',
                'is_active' => 'sometimes|boolean',
                'resume_required' => 'nullable|boolean',
                'country_id' => 'nullable|exists:countries,id',
                'state_id' => 'nullable|exists:states,id',
                'city_id' => 'nullable|exists:cities,id',
                'pipeline_id' => 'nullable|required_if:application_type,internal|exists:recruitment_pipelines,id',
                'ai_scoring_enabled' => 'nullable|boolean',
                'keyword_scoring_enabled' => 'nullable|boolean',
            ], [
                'pipeline_id.required_if' => 'The pipeline is required.',
            ]);

            $oldPipelineId = $job->pipeline_id;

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
                'is_active',
                'resume_required',
                'country_id',
                'state_id',
                'city_id',
                'pipeline_id',
                'ai_scoring_enabled',
                'keyword_scoring_enabled'
            ]));

            if ($request->application_type !== 'external' && $request->has('pipeline_id') && $request->pipeline_id != $oldPipelineId) {
                $template = \App\Models\RecruitmentPipeline::find($request->pipeline_id);
                if ($template && $template->is_template) {
                    app(\App\Services\PipelineService::class)->applyTemplate($job, $template);
                }
            }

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

            return response()->json(null, 204);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete job'], 500);
        }
    }
}
