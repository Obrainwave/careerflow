<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class EnsureAdmin
{
    /**
     * Only allows users with account level 5 (admin) or 9 (superadmin).
     */
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user();

        if (!$user || !$user->isAdmin()) {
            return response()->json(['error' => 'Forbidden. Administrator access required.'], 403);
        }

        return $next($request);
    }
}
