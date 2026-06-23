<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\CompanyReview;
use Illuminate\Http\Request;

class CompanyReviewController extends Controller
{
    public function index($slug)
    {
        $company = Company::where('slug', $slug)->firstOrFail();
        
        $reviews = $company->reviews()
            ->with('user:id,name,avatar')
            ->latest()
            ->paginate(10);
            
        return response()->json([
            'reviews' => $reviews,
            'stats' => [
                'average_rating' => (float) $company->reviews()->avg('rating'),
                'total_reviews' => $company->reviews()->count(),
            ]
        ]);
    }

    public function store(Request $request, $slug)
    {
        $company = Company::where('slug', $slug)->firstOrFail();
        
        $request->validate([
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'nullable|string|max:1000',
        ]);

        $review = CompanyReview::updateOrCreate(
            ['company_id' => $company->id, 'user_id' => $request->user()->id],
            ['rating' => $request->rating, 'comment' => $request->comment]
        );

        return response()->json([
            'message' => 'Review submitted successfully',
            'review' => $review->load('user:id,name,avatar')
        ]);
    }
}
