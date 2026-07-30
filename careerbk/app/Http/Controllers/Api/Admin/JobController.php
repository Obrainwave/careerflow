<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\JobPosting;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Log;

class JobController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        try {
            $query = JobPosting::with(['company', 'category', 'socialPosts'])->withCount('applications');

            if ($request->filled('q')) {
                $q = $request->q;
                $query->where(function ($sq) use ($q) {
                    $sq->where('title', 'ilike', "%{$q}%")
                        ->orWhereHas('company', function ($cq) use ($q) {
                            $cq->where('name', 'ilike', "%{$q}%");
                        });
                });
            }

            if ($request->filled('category_id')) {
                $query->where('category_id', $request->category_id);
            }

            if ($request->filled('company_id')) {
                $query->where('company_id', $request->company_id);
            }

            if ($request->filled('status')) {
                $query->where('status', $request->status);
            }

            if ($request->filled('date_from')) {
                $query->whereDate('created_at', '>=', $request->date_from);
            }

            if ($request->filled('date_to')) {
                $query->whereDate('created_at', '<=', $request->date_to);
            }

            return response()->json(
                $query->orderByDesc('created_at')
                    ->paginate($request->input('per_page', 20))
            );
        } catch (\Exception $e) {
            Log::error('Admin\JobController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch jobs'], 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        try {
            // Cast booleans from FormData strings
            if ($request->has('is_active')) {
                $request->merge(['is_active' => filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN)]);
            }
            if ($request->has('is_pinned')) {
                $request->merge(['is_pinned' => filter_var($request->is_pinned, FILTER_VALIDATE_BOOLEAN)]);
            }
            if ($request->has('resume_required')) {
                $request->merge(['resume_required' => filter_var($request->resume_required, FILTER_VALIDATE_BOOLEAN)]);
            }

            $validated = $request->validate([
                'title' => 'required|string|max:255',
                'company_id' => 'required|exists:companies,id',
                'category_id' => 'required|exists:categories,id',
                'description' => 'required|string',
                'location' => 'required|string|in:remote,on-site,hybrid',
                'type' => 'nullable|string|max:255',
                'salary_metadata' => 'nullable|array',
                'salary_metadata.min' => 'nullable|numeric',
                'salary_metadata.max' => 'nullable|numeric',
                'salary_metadata.currency' => 'nullable|string',
                'salary_metadata.period' => 'nullable|string',
                'is_active' => 'boolean',
                'is_pinned' => 'boolean',
                'application_type' => 'nullable|string|in:internal,external',
                'external_url' => 'nullable|url|max:1024',
                'resume_required' => 'boolean',
                'status' => 'nullable|string|in:pending,approved,rejected,closed',
                'rejection_reason' => 'nullable|string',
                'country_id' => 'nullable|exists:countries,id',
                'state_id' => 'nullable|exists:states,id',
                'city_id' => 'nullable|exists:cities,id',
            ]);

            $validated['slug'] = Str::slug($validated['title']) . '-' . uniqid();

            $contact = null;
            if (
                $request->filled('contact_email') ||
                $request->filled('contact_phone') ||
                $request->filled('contact_whatsapp') ||
                $request->filled('contact_instructions')
            ) {
                $contact = [
                    'email' => $request->contact_email,
                    'phone' => $request->contact_phone,
                    'whatsapp' => $request->contact_whatsapp,
                    'instructions' => $request->contact_instructions,
                ];
            }
            $validated['admin_sourced_contact'] = $contact;
            $validated['is_sourced_job'] = true;

            $job = JobPosting::create($validated);

            return response()->json($job, 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Admin\JobController@store failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create job'], 500);
        }
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, JobPosting $job)
    {
        try {
            // Cast booleans from FormData strings
            if ($request->has('is_active')) {
                $request->merge(['is_active' => filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN)]);
            }
            if ($request->has('is_pinned')) {
                $request->merge(['is_pinned' => filter_var($request->is_pinned, FILTER_VALIDATE_BOOLEAN)]);
            }
            if ($request->has('resume_required')) {
                $request->merge(['resume_required' => filter_var($request->resume_required, FILTER_VALIDATE_BOOLEAN)]);
            }

            $validated = $request->validate([
                'title' => 'sometimes|required|string|max:255',
                'company_id' => 'sometimes|required|exists:companies,id',
                'category_id' => 'sometimes|required|exists:categories,id',
                'description' => 'sometimes|required|string',
                'location' => 'sometimes|required|string|in:remote,on-site,hybrid',
                'type' => 'sometimes|nullable|string|max:255',
                'salary_metadata' => 'nullable|array',
                'salary_metadata.min' => 'nullable|numeric',
                'salary_metadata.max' => 'nullable|numeric',
                'salary_metadata.currency' => 'nullable|string',
                'salary_metadata.period' => 'nullable|string',
                'is_active' => 'boolean',
                'is_pinned' => 'boolean',
                'application_type' => 'sometimes|nullable|string|in:internal,external',
                'external_url' => 'sometimes|nullable|url|max:1024',
                'resume_required' => 'boolean',
                'status' => 'sometimes|nullable|string|in:pending,approved,rejected,closed',
                'rejection_reason' => 'sometimes|nullable|string',
                'country_id' => 'nullable|exists:countries,id',
                'state_id' => 'nullable|exists:states,id',
                'city_id' => 'nullable|exists:cities,id',
            ]);

            if (isset($validated['title']) && $validated['title'] !== $job->title) {
                $validated['slug'] = Str::slug($validated['title']) . '-' . uniqid();
            }

            $contact = null;
            if (
                $request->filled('contact_email') ||
                $request->filled('contact_phone') ||
                $request->filled('contact_whatsapp') ||
                $request->filled('contact_instructions')
            ) {
                $contact = [
                    'email' => $request->contact_email,
                    'phone' => $request->contact_phone,
                    'whatsapp' => $request->contact_whatsapp,
                    'instructions' => $request->contact_instructions,
                ];
            }
            // Only update contact if any contact field was present in the request OR it was explicitly emptied
            // Actually, in admin form, if they submit empty fields, we should clear it.
            // A typical FormData submission might send empty strings.
            if ($request->has('contact_email') || $request->has('contact_phone') || $request->has('contact_whatsapp') || $request->has('contact_instructions')) {
                $validated['admin_sourced_contact'] = $contact;
            }

            $job->update($validated);

            return response()->json($job);
        } catch (ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Admin\JobController@update failed: ' . $e->getMessage());
            return response()->json(['error' => $job->getMessage() ?? 'Failed to update job'], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(JobPosting $job)
    {
        try {
            $job->delete();
            return response()->json(null, 204);
        } catch (\Exception $e) {
            Log::error('Admin\JobController@destroy failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete job'], 500);
        }
    }
}
