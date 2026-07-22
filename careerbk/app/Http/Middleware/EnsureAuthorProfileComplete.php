<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class EnsureAuthorProfileComplete
{
    public function handle(Request $request, Closure $next)
    {
        $author = $request->user()?->author;

        if (!$author || !$author->isProfileComplete()) {
            return response()->json([
                'error' => 'Profile incomplete',
                'profile_incomplete' => true
            ], 403);
        }

        return $next($request);
    }
}
