<?php

namespace App\Http\Controllers\Api\Shared;

use App\Http\Controllers\Controller;
use App\Models\JobAlert;
use App\Models\User;
use App\Models\UserSetting;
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

        // 1. Deactivate all matching job alerts for this email
        JobAlert::where('email', $email)->update(['is_active' => false]);

        // 2. If a registered user account exists, update their notification preferences
        $user = User::where('email', $email)->first();
        if ($user) {
            UserSetting::updateOrCreate(
                ['user_id' => $user->id],
                ['receive_updates' => false]
            );
        }

        return response()->json([
            'status' => 'success',
            'message' => 'You have been successfully unsubscribed from further marketing emails.'
        ]);
    }
}
