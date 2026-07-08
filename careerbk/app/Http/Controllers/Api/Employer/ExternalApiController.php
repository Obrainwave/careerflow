<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\BlogPost;
use App\Models\Category;
use App\Models\JobPosting;
use Illuminate\Http\Request;

class ExternalApiController extends Controller
{


    /**
     * Fetch blogs for external API.
     */
    public function blogs(Request $request)
    {
        try {

            $query = BlogPost::query()->with('category:id,name,slug');

            // Professional filtering: category slug
            if ($request->filled('category')) {
                $query->whereHas('category', function ($q) use ($request) {
                    $q->where('slug', $request->category)->orWhere('name', $request->category);
                });
            }

            // Professional filtering: keywords (title or excerpt)
            if ($request->filled('keywords')) {
                $keywords = $request->keywords;
                $query->where(function ($q) use ($keywords) {
                    $q->where('title', 'like', "%{$keywords}%")
                        ->orWhere('excerpt', 'like', "%{$keywords}%");
                });
            }

            // Professional filtering: date range
            if ($request->filled('start_date')) {
                $query->whereDate('created_at', '>=', $request->start_date);
            }
            if ($request->filled('end_date')) {
                $query->whereDate('created_at', '<=', $request->end_date);
            }

            // Pagination
            $perPage = $request->input('per_page', 15);
            $blogs = $query->latest()->paginate($perPage);

            // Map data to exclude content
            $blogs->getCollection()->transform(function ($blog) {
                unset($blog->category->id);
                return [
                    'id' => $blog->id,
                    'title' => $blog->title,
                    'excerpt' => $blog->excerpt,
                    'category' => $blog->category->name,
                    'image' => str_starts_with($blog->image ?? '', 'http') ? $blog->image : url($blog->image),
                    'url' => config('app.frontend_url') . '/blog/' . $blog->slug,
                    'reading_time' => $blog->reading_time,
                    'created_at' => $blog->created_at,
                ];
            });

            return response()->json($blogs);
        } catch (\Exception $e) {
            $code = $e->getCode() ?: 500;
            if ($code < 400 || $code > 599)
                $code = 500;
            return response()->json(['error' => 'Failed to fetch blogs', 'details' => $e->getMessage()], $code);
        }
    }

    /**
     * Fetch jobs for external API.
     */
    public function jobs(Request $request)
    {
        try {

            $query = JobPosting::query()->with('category:id,name,slug');

            // Only public or active jobs (assuming standard job board logic)
            $query->where('status', 'approved'); // adjust status column/value if necessary

            // Professional filtering: category slug
            if ($request->filled('category')) {
                $query->whereHas('category', function ($q) use ($request) {
                    $q->where('slug', $request->category)->orWhere('name', $request->category);
                });
            }

            // Professional filtering: keywords
            if ($request->filled('keywords')) {
                $keywords = $request->keywords;
                $query->where(function ($q) use ($keywords) {
                    $q->where('title', 'like', "%{$keywords}%")
                        ->orWhere('location', 'like', "%{$keywords}%"); // assuming location column exists
                });
            }

            // Professional filtering: date range
            if ($request->filled('start_date')) {
                $query->whereDate('created_at', '>=', $request->start_date);
            }
            if ($request->filled('end_date')) {
                $query->whereDate('created_at', '<=', $request->end_date);
            }

            // Pagination
            $perPage = $request->input('per_page', 15);
            $jobs = $query->latest()->paginate($perPage);

            // Map data to exclude job description
            $jobs->getCollection()->transform(function ($job) {
                $jobArray = $job->toArray();
                $jobArray['category'] = $job->category->name;
                $jobArray['company'] = $job->company->name;
                $jobArray['about_company'] = $job->company->description;
                $jobArray['company_logo'] = str_starts_with($job->company->logo ?? '', 'http') ? $job->company->logo : url($job->company->logo);

                unset($jobArray['description']);
                unset($jobArray['company_id']);
                unset($jobArray['pipeline_snapshot']);
                unset($jobArray['rejection_reason']);
                unset($jobArray['is_homepage_featured']);
                unset($jobArray['is_advert_placed']);
                unset($jobArray['promotion_ends_at']);
                unset($jobArray['vector_description']);
                unset($jobArray['is_pinned']);
                unset($jobArray['pipeline_id']);
                unset($jobArray['ai_scoring_enabled']);
                unset($jobArray['keyword_scoring_enabled']);
                unset($jobArray['category_id']);
                unset($jobArray['salary_metadata']['min_usd']);
                unset($jobArray['salary_metadata']['max_usd']);

                return $jobArray;
            });

            return response()->json($jobs);
        } catch (\Exception $e) {
            $code = $e->getCode() ?: 500;
            if ($code < 400 || $code > 599)
                $code = 500;
            return response()->json(['error' => 'Failed to fetch jobs', 'details' => $e->getMessage()], $code);
        }
    }

    /**
     * Fetch categories for external API.
     */
    public function categories(Request $request)
    {
        try {

            $query = Category::query();

            $query->whereIn('type', ['blog', 'job']);

            // Parameter to filter by type ('blog' or 'job')
            if ($request->filled('type')) {
                $query->where('type', $request->type);
            }

            // Pagination
            $perPage = $request->input('per_page', 50);
            $categories = $query->paginate($perPage);

            return response()->json($categories);
        } catch (\Exception $e) {
            $code = $e->getCode() ?: 500;
            if ($code < 400 || $code > 599)
                $code = 500;
            return response()->json(['error' => 'Failed to fetch categories', 'details' => $e->getMessage()], $code);
        }
    }
}
