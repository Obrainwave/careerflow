<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\CompanyReview;
use Illuminate\Http\Request;

class CompanyReviewController extends Controller
{
    public function index(Request $request)
    {
        $query = CompanyReview::with(['company:id,name,slug', 'user:id,name,email']);

        if ($request->search) {
            $query->where(function($q) use ($request) {
                $q->whereHas('company', function($q) use ($request) {
                    $q->where('name', 'like', '%' . $request->search . '%');
                })->orWhereHas('user', function($q) use ($request) {
                    $q->where('name', 'like', '%' . $request->search . '%')
                      ->orWhere('email', 'like', '%' . $request->search . '%');
                })->orWhere('comment', 'like', '%' . $request->search . '%');
            });
        }

        $reviews = $query->latest()->paginate(15);

        return response()->json($reviews);
    }

    public function destroy($id)
    {
        $review = CompanyReview::findOrFail($id);
        $review->delete();

        return response()->json(['message' => 'Review deleted successfully']);
    }
}
