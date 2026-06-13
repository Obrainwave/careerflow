<?php

namespace App\Http\Controllers\Api\Shared;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\ApplicationRating;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class RatingController extends Controller
{
    /**
     * Store or update a rating.
     */
    public function store(Request $request, $appId)
    {
        try {
            $request->validate([
                'rating' => 'required|integer|min:1|max:5',
                'feedback' => 'nullable|string',
            ]);

            $application = JobApplication::findOrFail($appId);

            $rating = ApplicationRating::updateOrCreate(
                [
                    'application_id' => $application->id,
                    'rated_by' => $request->user()->id,
                ],
                [
                    'rating' => $request->rating,
                    'feedback' => $request->feedback,
                ]
            );

            return response()->json($rating->load('rater'));
        } catch (\Exception $e) {
            Log::error('Failed to save rating: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to save rating'], 500);
        }
    }

    /**
     * Remove the specified rating.
     */
    public function destroy(Request $request, $appId, $id)
    {
        try {
            $rating = ApplicationRating::where('application_id', $appId)
                ->where('rated_by', $request->user()->id)
                ->findOrFail($id);

            $rating->delete();

            return response()->json(['message' => 'Rating deleted successfully']);
        } catch (\Exception $e) {
            Log::error('Failed to delete rating: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete rating'], 500);
        }
    }
}
