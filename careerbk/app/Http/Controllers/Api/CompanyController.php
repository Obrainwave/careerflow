<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use Illuminate\Http\Request;

class CompanyController extends Controller
{
    /**
     * Get top hiring companies based on job posting count.
     */
    public function index(Request $request)
    {
        try {
            $limit = $request->query('limit', 4);
            
            $companies = Company::withCount(['jobPostings' => function ($query) {
                $query->where('is_active', true);
            }])
            ->orderByDesc('job_postings_count')
            ->limit($limit)
            ->get();

            return response()->json($companies);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch top companies'], 500);
        }
    }

    /**
     * Show a public company profile by slug and increment profile views.
     */
    public function show(Request $request, $slug)
    {
        try {
            $company = Company::where('slug', $slug)
                ->withCount(['reviews', 'followers'])
                ->withAvg('reviews', 'rating')
                ->firstOrFail();

            // Increment profile views
            $company->increment('profile_views');

            // Load active, approved job postings
            $company->load(['jobPostings' => function ($query) {
                $query->where('is_active', true)
                    ->where('status', 'approved')
                    ->with('category')
                    ->latest();
            }]);

            $user = $request->user('sanctum') ?? auth('sanctum')->user();
            $isFollowing = $user ? $user->followedCompanies()->where('company_id', $company->id)->exists() : false;

            $companyData = $company->toArray();
            $companyData['is_following'] = $isFollowing;

            return response()->json($companyData);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Company not found'], 404);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch company profile'], 500);
        }
    }
}
