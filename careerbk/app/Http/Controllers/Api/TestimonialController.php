<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Testimonial;

class TestimonialController extends Controller
{
    /**
     * GET /api/testimonials
     * Returns all active testimonials.
     */
    public function index()
    {
        try {
            $testimonials = Testimonial::where('is_active', true)
                ->orderBy('created_at', 'desc')
                ->get();

            return response()->json($testimonials);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch testimonials'], 500);
        }
    }
}
