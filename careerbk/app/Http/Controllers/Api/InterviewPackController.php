<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\InterviewPack;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class InterviewPackController extends Controller
{
    /**
     * GET /api/interview-packs
     */
    public function index(Request $request)
    {
        try {
            $q = $request->query('q');
            $page = $request->query('page', 1);

            $query = InterviewPack::withCount(['questions' => function ($q) {
                    $q->where('is_active', true);
                }])
                ->where('is_published', true);

            $isPersonalized = false;

            if ($q) {
                $query->where(function ($sub) use ($q) {
                    $sub->where('title', 'ILIKE', "%{$q}%")
                        ->orWhere('description', 'ILIKE', "%{$q}%");
                });
            } else if ($guestPrefs = $request->query('guest_preferences')) {
                $prefPhrases = collect(explode(',', $guestPrefs))
                    ->map(fn($t) => trim($t))
                    ->filter()
                    ->values();

                $phraseTerms = $prefPhrases->map(function ($phrase) {
                    return collect(explode(' ', $phrase))
                        ->map(fn($w) => preg_replace('/[^a-zA-Z0-9]/', '', $w))
                        ->filter()
                        ->map(fn($w) => "{$w}:*")
                        ->implode(' & ');
                })->filter()->values();

                if ($phraseTerms->isNotEmpty()) {
                    $weights = [1.0, 0.7, 0.5, 0.3, 0.2];
                    $tsvCol = "to_tsvector('english', title || ' ' || COALESCE(description, ''))";

                    $ftParts = [];
                    $ftBindings = [];
                    foreach ($phraseTerms as $i => $terms) {
                        $w = $weights[$i] ?? 0.1;
                        $ftParts[] = "({$w} * COALESCE(ts_rank({$tsvCol}, to_tsquery('english', ?)), 0))";
                        $ftBindings[] = $terms;
                    }
                    $ftExpr = implode(' + ', $ftParts);
                    $query->selectRaw("interview_packs.*, ({$ftExpr}) AS relevance_score", $ftBindings);
                    $query->orderBy('relevance_score', 'desc');
                    $isPersonalized = true;
                }
            }

            $query->orderBy('created_at', 'desc');

            $results = $query->paginate(15);
            
            $response = $results->toArray();
            $response['personalized'] = $isPersonalized;

            return response()->json($response);
        } catch (\Exception $e) {
            Log::error('InterviewPackController@index failed: ' . $e->getMessage(), [
                'filters' => $request->all(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'error' => 'Failed to fetch interview packs',
            ], 500);
        }
    }

    /**
     * GET /api/interview-packs/{slug}
     */
    public function show(string $slug)
    {
        try {
            $pack = InterviewPack::with(['questions' => function ($q) {
                    $q->where('is_active', true);
                }])
                ->where('slug', $slug)
                ->where('is_published', true)
                ->firstOrFail();

            // Increment views on server-side during fetch (per user instruction)
            InterviewPack::where('id', $pack->id)->increment('views_count');

            return response()->json($pack);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Interview pack not found'], 404);
        } catch (\Exception $e) {
            Log::error('InterviewPackController@show failed: ' . $e->getMessage(), ['slug' => $slug]);

            return response()->json([
                'error' => 'Failed to fetch interview pack',
            ], 500);
        }
    }

    /**
     * GET /api/interview-packs/{slug}/related
     */
    public function related(string $slug)
    {
        try {
            $pack = InterviewPack::where('slug', $slug)->firstOrFail();

            $relatedPacks = InterviewPack::withCount(['questions' => function ($q) {
                    $q->where('is_active', true);
                }])
                ->where('is_published', true)
                ->where('id', '!=', $pack->id)
                ->orderBy('created_at', 'desc') // User requested newest for now
                ->limit(6) // 3-6 limit specified in spec
                ->get();

            return response()->json($relatedPacks);
        } catch (\Exception $e) {
            Log::error('InterviewPackController@related failed: ' . $e->getMessage(), ['slug' => $slug]);
            return response()->json(['error' => 'Failed to fetch related packs'], 500);
        }
    }
}
