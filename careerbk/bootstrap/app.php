<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        channels: __DIR__ . '/../routes/channels.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->trustProxies(at: '*');
        $middleware->redirectTo(
            guests: '/api/auth/login', // Fallback for web, but for API we should ensure JSON
            users: '/'
        );
        $middleware->alias([
            'feature' => \App\Http\Middleware\CheckPlanFeature::class,
            'author' => \App\Http\Middleware\EnsureIsAuthor::class,
            'author.profile' => \App\Http\Middleware\EnsureAuthorProfileComplete::class,
            'author.approved' => \App\Http\Middleware\EnsureAuthorApproved::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (\Illuminate\Database\Eloquent\ModelNotFoundException $e, $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'error' => 'Resource not found',
                    'message' => 'The requested item could not be found or has already been removed.'
                ], 404);
            }
        });
    })->create();
