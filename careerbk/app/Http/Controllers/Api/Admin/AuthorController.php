<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Author;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class AuthorController extends Controller
{
    public function index(Request $request)
    {
        $query = Author::query();

        if ($request->has('q') && !empty($request->q)) {
            $query->where('name', 'like', '%' . $request->q . '%')
                  ->orWhere('title', 'like', '%' . $request->q . '%');
        }

        $perPage = $request->input('per_page', 20);
        $authors = $query->latest()->paginate($perPage);

        return response()->json($authors);
    }

    public function store(Request $request)
    {
        // Decode social_media if it was sent as a JSON string from FormData
        if ($request->has('social_media') && is_string($request->social_media)) {
            $request->merge(['social_media' => json_decode($request->social_media, true)]);
        }

        $validated = $request->validate([
            'title' => 'nullable|string|max:255',
            'name' => 'required|string|max:255',
            'specialty' => 'nullable|string|max:255',
            'social_media' => 'nullable|array',
            'website' => 'nullable|url|max:255',
            'about' => 'required|string|min:100|max:200',
            'avatar' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg,webp|max:2048'
        ]);

        if ($request->hasFile('avatar')) {
            $path = $request->file('avatar')->store('avatars', 'public');
            $validated['avatar'] = Storage::url($path);
        }

        $author = Author::create($validated);

        return response()->json([
            'message' => 'Author created successfully',
            'data' => $author
        ], 201);
    }

    public function show(Author $author)
    {
        return response()->json($author);
    }

    public function update(Request $request, Author $author)
    {
        // Decode social_media if it was sent as a JSON string from FormData
        if ($request->has('social_media') && is_string($request->social_media)) {
            $request->merge(['social_media' => json_decode($request->social_media, true)]);
        }

        $validated = $request->validate([
            'title' => 'nullable|string|max:255',
            'name' => 'required|string|max:255',
            'specialty' => 'nullable|string|max:255',
            'social_media' => 'nullable|array',
            'website' => 'nullable|url|max:255',
            'about' => 'required|string|min:100|max:200',
            'avatar' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg,webp|max:2048'
        ]);

        if ($request->hasFile('avatar')) {
            $path = $request->file('avatar')->store('avatars', 'public');
            $validated['avatar'] = Storage::url($path);
        }

        $author->update($validated);

        return response()->json([
            'message' => 'Author updated successfully',
            'data' => $author
        ]);
    }

    public function destroy(Author $author)
    {
        // Unlink author from blog posts before deleting or rely on nullOnDelete
        $author->delete();

        return response()->json([
            'message' => 'Author deleted successfully'
        ]);
    }
}
