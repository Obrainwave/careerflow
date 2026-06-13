<?php

namespace App\Http\Controllers\Api\Candidate;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\OfferLetter;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class OfferLetterController extends Controller
{
    /**
     * Show the offer letter to candidate.
     */
    public function show(Request $request, $appId)
    {
        try {
            $application = JobApplication::where('user_id', $request->user()->id)->findOrFail($appId);

            $offer = OfferLetter::where('application_id', $application->id)
                ->whereIn('status', ['issued', 'accepted', 'rejected'])
                ->first();

            if (!$offer) {
                return response()->json(null);
            }

            return response()->json($offer);
        } catch (\Exception $e) {
            Log::error('Failed to fetch candidate offer letter: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch offer letter'], 500);
        }
    }

    /**
     * Respond to an offer letter.
     */
    public function respond(Request $request, $appId, NotificationService $notificationService)
    {
        try {
            $request->validate([
                'status' => 'required|in:accepted,rejected',
            ]);

            $application = JobApplication::where('user_id', $request->user()->id)->findOrFail($appId);

            $offer = OfferLetter::where('application_id', $application->id)
                ->where('status', 'issued')
                ->firstOrFail();

            $offer->update([
                'status' => $request->status,
                'candidate_response_at' => now(),
            ]);

            // Notify employer
            $notificationService->sendOfferResponseEmail($application, $offer);

            app(\App\Services\TimelineService::class)->log(
                $application->id,
                'offer_' . $request->status,
                ['offer_id' => $offer->id],
                $request->user()->id
            );

            return response()->json($offer);
        } catch (\Exception $e) {
            Log::error('Failed to respond to offer letter: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to respond to offer'], 500);
        }
    }
}
