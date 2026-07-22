<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class EnsureAuthorApproved
{
    public function handle(Request $request, Closure $next)
    {
        $author = $request->user()?->author;

        if (!$author || !$author->is_approved) {
            return response()->json([
                'error' => 'Account not approved',
                'not_approved' => true
            ], 403);
        }

        return $next($request);
    }
}
