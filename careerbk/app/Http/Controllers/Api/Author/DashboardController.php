<?php

namespace App\Http\Controllers\Api\Author;

use App\Http\Controllers\Controller;
use App\Models\AuthorQualifiedView;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        try {
            $author = $request->user()->author;
            $paymentInfo = $author->paymentInfo;
            $wallet = $author->wallet;
            
            $submissionStats = [
                'pending' => $author->submissions()->where('status', 'pending')->count(),
                'approved' => $author->submissions()->where('status', 'approved')->count(),
                'rejected' => $author->submissions()->where('status', 'rejected')->count(),
            ];

            $totalQualifiedViews = AuthorQualifiedView::where('author_id', $author->id)->count();
            
            $recentSubmissions = $author->submissions()
                ->with(['topic', 'category'])
                ->orderBy('created_at', 'desc')
                ->take(5)
                ->get();

            return response()->json([
                'is_approved' => (bool)$author->is_approved,
                'profile_complete' => $author->isProfileComplete(),
                'payment_info_complete' => $paymentInfo ? $paymentInfo->is_complete : false,
                'wallet' => [
                    'balance' => $wallet ? $wallet->balance : 0,
                    'total_earned' => $wallet ? $wallet->total_earned : 0,
                    'total_paid' => $wallet ? $wallet->total_paid : 0,
                ],
                'submission_stats' => $submissionStats,
                'total_qualified_views' => $totalQualifiedViews,
                'recent_submissions' => $recentSubmissions,
            ]);
        } catch (\Exception $e) {
            Log::error('Author/DashboardController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load dashboard'], 500);
        }
    }
}
