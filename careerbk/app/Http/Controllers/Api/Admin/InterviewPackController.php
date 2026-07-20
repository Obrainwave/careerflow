<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\InterviewPack;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;

class InterviewPackController extends Controller
{
    /**
     * GET /api/admin/interview-packs
     */
    public function index(Request $request)
    {
        try {
            $query = InterviewPack::with('socialPosts')->withCount('questions');

            if ($search = $request->query('search')) {
                $query->where(function ($q) use ($search) {
                    $q->where('title', 'ILIKE', "%{$search}%")
                        ->orWhere('description', 'ILIKE', "%{$search}%");
                });
            }

            $query->orderBy('created_at', 'desc');

            $paginator = $query->paginate($request->query('per_page', 10));

            return response()->json($paginator);
        } catch (\Exception $e) {
            Log::error('Admin\InterviewPackController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch interview packs'], 500);
        }
    }

    /**
     * POST /api/admin/interview-packs
     */
    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'title' => 'required|string|max:255',
                'description' => 'nullable|string',
                'meta_title' => 'nullable|string|max:255',
                'meta_description' => 'nullable|string',
                'estimated_read_time' => 'nullable|integer|min:1',
                'is_published' => 'boolean',
            ]);

            $validated['created_by'] = $request->user()?->id;

            $pack = InterviewPack::create($validated);

            $this->flushCache();

            return response()->json($pack, 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Admin\InterviewPackController@store failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create interview pack'], 500);
        }
    }

    /**
     * GET /api/admin/interview-packs/{id}
     */
    public function show($id)
    {
        try {
            $pack = InterviewPack::withCount('questions')->findOrFail($id);
            return response()->json($pack);
        } catch (\Exception $e) {
            Log::error('Admin\InterviewPackController@show failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch interview pack'], 500);
        }
    }

    /**
     * PUT /api/admin/interview-packs/{id}
     */
    public function update(Request $request, $id)
    {
        try {
            $pack = InterviewPack::findOrFail($id);

            $validated = $request->validate([
                'title' => 'sometimes|required|string|max:255',
                'description' => 'nullable|string',
                'meta_title' => 'nullable|string|max:255',
                'meta_description' => 'nullable|string',
                'estimated_read_time' => 'nullable|integer|min:1',
                'is_published' => 'boolean',
            ]);

            if (isset($validated['title']) && $pack->title !== $validated['title']) {
                $validated['slug'] = Str::slug($validated['title']);
            }

            $pack->update($validated);

            $this->flushCache($pack);

            return response()->json($pack);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Admin\InterviewPackController@update failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to update interview pack'], 500);
        }
    }

    /**
     * DELETE /api/admin/interview-packs/{id}
     */
    public function destroy($id)
    {
        try {
            $pack = InterviewPack::findOrFail($id);
            $pack->delete();

            $this->flushCache($pack);

            return response()->json(['message' => 'Interview pack deleted successfully']);
        } catch (\Exception $e) {
            Log::error('Admin\InterviewPackController@destroy failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete interview pack'], 500);
        }
    }

    private function flushCache(?InterviewPack $pack = null)
    {
        Cache::tags(['interview-packs'])->flush();
    }
}
