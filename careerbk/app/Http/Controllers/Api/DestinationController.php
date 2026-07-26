<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Destination;
use Illuminate\Http\Request;

class DestinationController extends Controller
{
    /**
     * GET /api/destinations
     */
    public function index(Request $request)
    {
        try {
            $query = Destination::with(['category', 'author'])
                ->where('is_active', true)
                ->orderBy('created_at', 'desc');

            if ($request->has('search')) {
                $query->where(function ($q) use ($request) {
                    $q->where('name', 'ILIKE', '%' . $request->search . '%')
                        ->orWhere('country', 'ILIKE', '%' . $request->search . '%')
                        ->orWhere('description', 'ILIKE', '%' . $request->search . '%')
                        ->orWhere('excerpt', 'ILIKE', '%' . $request->search . '%');
                });
            }

            if ($request->filled('category_id')) {
                $categoryId = $request->category_id;
                $allIds = \Illuminate\Support\Facades\DB::select("
                    WITH RECURSIVE cat_tree AS (
                        SELECT id FROM categories WHERE id = ?
                        UNION ALL
                        SELECT c.id FROM categories c
                        INNER JOIN cat_tree ct ON ct.id = c.parent_id
                    )
                    SELECT id FROM cat_tree
                ", [$categoryId]);
                $allIds = collect($allIds)->pluck('id')->toArray();
                $query->whereIn('category_id', $allIds);
            }

            // Cost range filters if needed
            if ($request->filled('cost_min')) {
                $query->whereRaw(
                    "NULLIF(regexp_replace(cost_of_living, '[^0-9]', '', 'g'), '')::numeric >= ?",
                    [(int) $request->cost_min]
                );
            }

            if ($request->filled('cost_max')) {
                $query->whereRaw(
                    "NULLIF(regexp_replace(cost_of_living, '[^0-9]', '', 'g'), '')::numeric <= ?",
                    [(int) $request->cost_max]
                );
            }

            return response()->json($query->paginate($request->query('per_page', 10)));
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch destinations'], 500);
        }
    }

    /**
     * GET /api/destinations/{slug}
     */
    public function show(string $slug)
    {
        try {
            $destination = Destination::with(['category', 'affiliates', 'author'])
                ->where('slug', $slug)
                ->where('is_active', true)
                ->firstOrFail();

            return response()->json($destination);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Destination not found'], 404);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch destination'], 500);
        }
    }

    /**
     * GET /api/destinations/{slug}/adjacent
     */
    public function adjacent(string $slug)
    {
        try {
            $destination = Destination::with('category')
                ->where('slug', $slug)
                ->where('is_active', true)
                ->firstOrFail();

            $categoryIds = $destination->category
                ? $destination->category->getBranchIds()
                : ($destination->category_id ? [$destination->category_id] : []);

            $baseQuery = function () use ($categoryIds) {
                $q = Destination::select('id', 'name', 'slug', 'country', 'thumbnail', 'category_id')
                    ->with('category')
                    ->where('is_active', true);

                if (!empty($categoryIds)) {
                    $q->whereIn('category_id', $categoryIds);
                }

                return $q;
            };

            $previous = $baseQuery()
                ->where('id', '<', $destination->id)
                ->orderBy('id', 'desc')
                ->first();

            $next = $baseQuery()
                ->where('id', '>', $destination->id)
                ->orderBy('id', 'asc')
                ->first();

            return response()->json([
                'previous' => $previous,
                'next' => $next,
            ]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Destination not found'], 404);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch adjacent destinations'], 500);
        }
    }

    /**
     * POST /api/destinations/{slug}/track
     *
     * Track destination post telemetry: pageview, read heartbeat.
     */
    public function track(Request $request, string $slug)
    {
        try {
            $destination = Destination::where('slug', $slug)
                ->where('is_active', true)
                ->firstOrFail();

            $sessionId = $request->input('session_id');
            if (!$sessionId) {
                return response()->json(['error' => 'session_id is required'], 400);
            }

            $action = $request->input('action', 'view'); // view | heartbeat

            $visit = \App\Models\DestinationVisit::firstOrNew([
                'destination_id' => $destination->id,
                'session_id' => $sessionId,
            ]);

            if ($action === 'view') {
                $visit->visitor_ip = $request->ip();
                $visit->referrer = $request->input('referrer');
                $visit->bounce = $visit->bounce ?? true; // defaults to true
                if ($visit->exists) {
                    $visit->views = ($visit->views ?? 1) + 1;
                }
            } elseif ($action === 'heartbeat') {
                $durationIncrement = (int) $request->input('duration', 10);
                $visit->read_duration = ($visit->read_duration ?? 0) + $durationIncrement;

                // If user reads for more than 15 seconds, mark bounce as false
                if ($visit->read_duration >= 15) {
                    $visit->bounce = false;
                }
            }

            $visit->save();

            return response()->json([
                'success' => true,
                'read_duration' => $visit->read_duration,
                'bounce' => $visit->bounce,
            ]);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['error' => 'Destination not found'], 404);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('DestinationController@track failed: ' . $e->getMessage(), ['slug' => $slug, 'request' => $request->all()]);
            return response()->json(['error' => 'Failed to track destination telemetry', 'details' => $e->getMessage()], 500);
        }
    }
}
