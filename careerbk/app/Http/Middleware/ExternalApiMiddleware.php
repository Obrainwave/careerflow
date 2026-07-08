<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ExternalApiMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure  $next
     * @return \Symfony\Component\HttpFoundation\Response
     */
    public function handle(Request $request, Closure $next): Response
    {
        $request->headers->set('Accept', 'application/json');

        // Verify Sanctum token directly to avoid throwing standard AuthenticationException
        if (!auth('sanctum')->check()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid or missing API key. Please verify your Authorization header.',
                'code' => 401
            ], 401);
        }

        $user = auth('sanctum')->user();

        // Check if user is a company/employer
        if (!$user || !$user->isCompany()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Forbidden. Employer account access required.',
                'code' => 403
            ], 403);
        }

        // Validate token ability for external API access
        if (!$user->tokenCan('external-api')) {
            return response()->json([
                'status' => 'error',
                'message' => 'Forbidden. Your API key lacks the required scope to access this data.',
                'code' => 403
            ], 403);
        }

        // Set the authenticated user on the current request
        $request->setUserResolver(function () use ($user) {
            return $user;
        });

        return $next($request);
    }
}
