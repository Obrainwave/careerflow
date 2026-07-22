<?php

namespace App\Http\Controllers\Api\Author;

use App\Http\Controllers\Controller;
use App\Models\AuthorQualifiedView;
use App\Models\ContentSubmission;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class AnalyticsController extends Controller
{
    public function index(Request $request)
    {
        try {
            $author = $request->user()->author;

            $stats = AuthorQualifiedView::select(
                'blog_post_id',
                DB::raw('COUNT(*) as total_views')
            )
            ->where('author_id', $author->id)
            ->where('is_qualified', true) // assuming we only count qualified views for earnings
            ->groupBy('blog_post_id')
            ->get();

            // Transform to include title and earnings
            $stats->transform(function ($stat) {
                $submission = ContentSubmission::with(['topic'])
                    ->where('blog_post_id', $stat->blog_post_id)
                    ->first();
                    
                $payoutRate = optional(optional($submission)->topic)->payout_per_view ?? 0;
                
                return [
                    'blog_post_id' => $stat->blog_post_id,
                    'title' => optional($submission)->title ?? 'Unknown Post',
                    'total_views' => $stat->total_views,
                    'total_earnings' => $stat->total_views * $payoutRate,
                ];
            });

            return response()->json($stats);
        } catch (\Exception $e) {
            Log::error('Author/AnalyticsController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to load analytics'], 500);
        }
    }
}
