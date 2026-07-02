<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class MeController extends Controller
{
    /**
     * GET /api/auth/me
     * Returns the currently authenticated user's profile.
     */
    public function __invoke(Request $request)
    {
        try {
            $user = $request->user();

            $country = null;
            if ($user->location) {
                $parts = explode(',', $user->location);
                $country = trim(end($parts));
            }

            return response()->json([
                'id'       => $user->id,
                'name'     => $user->name,
                'email'    => $user->email,
                'role'     => $user->roleName(),
                'avatar'   => $user->avatar,
                'phone'    => $user->phone,
                'website'  => $user->website,
                'location' => $user->location,
                'country'  => $country,
            ]);
        } catch (\Exception $e) {
            Log::error('MeController failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to retrieve user.'], 500);
        }
    }
}
