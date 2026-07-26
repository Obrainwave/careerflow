<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Destination;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class DestinationController extends Controller
{
    public function index(Request $request)
    {
        try {
            $query = Destination::with(['category', 'socialPosts' => function ($q) {
                $q->select('id', 'entity_id', 'entity_type', 'status', 'scheduled_at', 'created_at', 'platforms')
                  ->whereIn('status', ['pending', 'processing']);
            }])
                ->withCount('visits')
                ->withSum('visits', 'views')
                ->orderBy('updated_at', 'desc');

            if ($request->has('search')) {
                $query->where('name', 'ILIKE', '%' . $request->search . '%')
                      ->orWhere('country', 'ILIKE', '%' . $request->search . '%');
            }

            if ($request->filled('category_id')) {
                $query->where('category_id', $request->category_id);
            }

            if ($request->filled('cost_of_living')) {
                $query->where('cost_of_living', 'ILIKE', '%' . $request->cost_of_living . '%');
            }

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

            $paginator = $query->paginate($request->query('per_page', 15));

            $stats = [
                'total' => Destination::count(),
                'active' => Destination::where('is_active', true)->count(),
                'inactive' => Destination::where('is_active', false)->count(),
                'total_views' => \App\Models\DestinationVisit::sum('views'),
                'month_views' => \App\Models\DestinationVisit::whereMonth('created_at', now()->month)
                    ->whereYear('created_at', now()->year)
                    ->sum('views'),
                'month_unique_views' => \App\Models\DestinationVisit::whereMonth('created_at', now()->month)
                    ->whereYear('created_at', now()->year)
                    ->count(),
            ];

            return response()->json(array_merge($paginator->toArray(), ['stats' => $stats]));
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Admin\DestinationController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch destinations'], 500);
        }
    }

    public function store(Request $request)
    {
        try {
            if ($request->has('tags') && is_string($request->tags)) {
                $request->merge(['tags' => json_decode($request->tags, true)]);
            }
            if ($request->has('sources') && is_string($request->sources)) {
                $request->merge(['sources' => json_decode($request->sources, true)]);
            }

            $validated = $request->validate([
                'name'            => 'required|string|max:255',
                'country'         => 'nullable|string|max:255',
                'cost_of_living'  => 'nullable|string|max:255',
                'internet_speed'  => 'nullable|string|max:255',
                'description'     => 'nullable|string',
                'excerpt'         => 'nullable|string|max:500',
                'thumbnail'       => 'nullable|image|max:3072',
                'external_link'   => 'nullable|string|max:255',
                'metadata'        => 'nullable|array',
                'is_active'       => 'boolean',
                'category_id'     => 'required|exists:categories,id',
                'author_id'       => 'nullable|exists:authors,id',
                'tags'            => 'nullable|array',
                'sources'         => 'nullable|array',
            ]);

            if ($request->hasFile('thumbnail')) {
                $path = $request->file('thumbnail')->store('travel', 'public');
                $validated['thumbnail'] = Storage::url($path);
            }

            $validated['slug'] = Str::slug($validated['name']);

            $destination = Destination::create($validated);

            return response()->json($destination, 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to create destination', 'details' => $e->getMessage()], 500);
        }
    }

    public function show(Destination $destination)
    {
        try {
            return response()->json($destination);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch destination'], 500);
        }
    }

    public function update(Request $request, Destination $destination)
    {
        try {
            if ($request->has('tags') && is_string($request->tags)) {
                $request->merge(['tags' => json_decode($request->tags, true)]);
            }
            if ($request->has('sources') && is_string($request->sources)) {
                $request->merge(['sources' => json_decode($request->sources, true)]);
            }

            $validated = $request->validate([
                'name'            => 'sometimes|required|string|max:255',
                'country'         => 'nullable|string|max:255',
                'cost_of_living'  => 'nullable|string|max:255',
                'internet_speed'  => 'nullable|string|max:255',
                'description'     => 'nullable|string',
                'excerpt'         => 'nullable|string|max:500',
                'thumbnail'       => $request->hasFile('thumbnail') ? 'nullable|image|max:2048' : 'nullable|string',
                'external_link'   => 'nullable|string|max:255',
                'metadata'        => 'nullable|array',
                'is_active'       => 'boolean',
                'category_id'     => 'required|exists:categories,id',
                'author_id'       => 'nullable|exists:authors,id',
                'tags'            => 'nullable|array',
                'sources'         => 'nullable|array',
            ]);

            if ($request->hasFile('thumbnail')) {
                $path = $request->file('thumbnail')->store('travel', 'public');
                $validated['thumbnail'] = Storage::url($path);
            }

            if (isset($validated['name'])) {
                $validated['slug'] = Str::slug($validated['name']);
            }

            $destination->update($validated);

            return response()->json($destination);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update destination', 'details' => $e->getMessage()], 500);
        }
    }

    public function destroy(Destination $destination)
    {
        try {
            $destination->delete();
            return response()->json(null, 204);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete destination'], 500);
        }
    }
}
