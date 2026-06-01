<?php

namespace App\Http\Controllers\Api\Shared;

use App\Http\Controllers\Controller;
use App\Models\JobAlert;
use Illuminate\Http\Request;

class MarketingController extends Controller
{
    /**
     * Unsubscribe from marketing campaigns.
     */
    public function unsubscribe(Request $request)
    {
        $email = $request->query('email');
        if (!$email) {
            return response()->json(['error' => 'Email parameter is missing.'], 400);
        }

        // Deactivate all matching job alerts
        JobAlert::where('email', $email)->update(['is_active' => false]);

        return response()->json([
            'status' => 'success',
            'message' => 'You have been successfully unsubscribed from further marketing emails.'
        ]);
    }
}
