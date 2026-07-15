<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\JobPosting;
use App\Models\BlogPost;
use App\Models\Destination;
use App\Models\Company;
use App\Models\InterviewPack;

class SitemapController extends Controller
{
    public function index()
    {
        try {
            // Fetch jobs (only approved and active ones)
            $jobs = JobPosting::where('status', 'approved')
                ->where('is_active', true)
                ->select('slug', 'updated_at')
                ->get();

            // Fetch blogs (only published ones)
            $blogs = BlogPost::where('status', 'published')
                ->select('slug', 'updated_at')
                ->get();

            // Fetch destinations (only active ones)
            $destinations = Destination::where('is_active', true)
                ->select('slug', 'updated_at')
                ->get();

            // Fetch companies
            $companies = Company::select('slug', 'updated_at')->get();

            // Fetch interview packs
            $interviewPacks = InterviewPack::where('is_published', true)
                ->select('slug', 'updated_at')
                ->get();

            return response()->json([
                'jobs' => $jobs,
                'blogs' => $blogs,
                'destinations' => $destinations,
                'companies' => $companies,
                'interviewPacks' => $interviewPacks,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('SitemapController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to generate sitemap URLs'], 500);
        }
    }
}
