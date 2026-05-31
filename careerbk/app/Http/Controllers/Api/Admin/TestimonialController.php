<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Testimonial;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class TestimonialController extends Controller
{
    /**
     * GET /api/admin/testimonials
     */
    public function index()
    {
        try {
            $testimonials = Testimonial::orderBy('created_at', 'desc')->get();
            return response()->json(['data' => $testimonials]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch testimonials'], 500);
        }
    }

    /**
     * POST /api/admin/testimonials
     */
    public function store(Request $request)
    {
        try {
            $request->validate([
                'name' => 'required|string|max:255',
                'title' => 'required|string|max:255',
                'quote' => 'required|string|max:255',
                'content' => 'required|string',
                'rating' => 'required|integer|min:1|max:5',
                'avatar' => 'nullable|image|max:2048',
                'is_active' => 'nullable|boolean',
            ]);

            $data = $request->only(['name', 'title', 'quote', 'content', 'rating']);
            $data['is_active'] = $request->input('is_active', true);

            if ($request->hasFile('avatar')) {
                $path = $request->file('avatar')->store('testimonials', 'public');
                $data['avatar'] = $path;
            }

            $testimonial = Testimonial::create($data);

            return response()->json([
                'message' => 'Testimonial created successfully',
                'data' => $testimonial
            ], 201);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to create testimonial', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * GET /api/admin/testimonials/{id}
     */
    public function show($id)
    {
        try {
            $testimonial = Testimonial::findOrFail($id);
            return response()->json(['data' => $testimonial]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Testimonial not found'], 404);
        }
    }

    /**
     * PUT /api/admin/testimonials/{id}
     * Note: Laravel PUT request does not support multipart/form-data natively.
     * Clients will send a POST request with _method = PUT.
     */
    public function update(Request $request, $id)
    {
        try {
            $testimonial = Testimonial::findOrFail($id);

            $request->validate([
                'name' => 'required|string|max:255',
                'title' => 'required|string|max:255',
                'quote' => 'required|string|max:255',
                'content' => 'required|string',
                'rating' => 'required|integer|min:1|max:5',
                'avatar' => 'nullable|image|max:2048',
                'is_active' => 'nullable',
            ]);

            $data = $request->only(['name', 'title', 'quote', 'content', 'rating']);
            
            // Handle boolean is_active correctly
            if ($request->has('is_active')) {
                $is_active = $request->input('is_active');
                $data['is_active'] = filter_var($is_active, FILTER_VALIDATE_BOOLEAN);
            }

            if ($request->hasFile('avatar')) {
                // Delete old avatar if exists
                if ($testimonial->avatar) {
                    Storage::disk('public')->delete($testimonial->avatar);
                }
                $path = $request->file('avatar')->store('testimonials', 'public');
                $data['avatar'] = $path;
            }

            $testimonial->update($data);

            return response()->json([
                'message' => 'Testimonial updated successfully',
                'data' => $testimonial
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to update testimonial', 'details' => $e->getMessage()], 500);
        }
    }

    /**
     * DELETE /api/admin/testimonials/{id}
     */
    public function destroy($id)
    {
        try {
            $testimonial = Testimonial::findOrFail($id);

            if ($testimonial->avatar) {
                Storage::disk('public')->delete($testimonial->avatar);
            }

            $testimonial->delete();

            return response()->json(['message' => 'Testimonial deleted successfully']);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete testimonial'], 500);
        }
    }
}
