<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::post('/ingest', [\App\Http\Controllers\Api\IngestController::class, 'store'])->name('api.ingest.store');
Route::post('/analytics/vitals', [\App\Http\Controllers\Api\AnalyticsController::class, 'logVital']);
Route::get('/currency/detect', function (Request $request, \App\Services\CurrencyService $currencyService) {
    $currency = $currencyService->detectCurrency($request);
    return response()->json([
        'currency' => $currency,
        'gateways' => $currencyService->getGateways($currency)
    ]);
});

Route::get('/payments/callback/{gateway}', [\App\Http\Controllers\Api\Employer\PaymentController::class, 'callback'])
    ->name('api.payments.callback');

// -------------------------------------------------------------------------
// Auth Routes (rate-limited to 5 req/min on login, 3/min on register)
// -------------------------------------------------------------------------
Route::prefix('auth')->group(function () {
    Route::post('/login',    \App\Http\Controllers\Api\Auth\LoginController::class)
        ->middleware('throttle:5,1')
        ->name('auth.login');

    Route::post('/register', \App\Http\Controllers\Api\Auth\RegisterController::class)
        ->middleware('throttle:3,1')
        ->name('auth.register');

    Route::post('/verify',              [\App\Http\Controllers\Api\Auth\VerificationController::class, 'verify'])->name('auth.verify');
    Route::post('/resend-verification', [\App\Http\Controllers\Api\Auth\VerificationController::class, 'resend'])->name('auth.resend');

    Route::post('/forgot-password',     [\App\Http\Controllers\Api\Auth\ForgotPasswordController::class, 'sendOtp'])->name('auth.forgot-password');
    Route::post('/reset-password',      [\App\Http\Controllers\Api\Auth\ForgotPasswordController::class, 'resetPassword'])->name('auth.reset-password');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me',     \App\Http\Controllers\Api\Auth\MeController::class)->name('auth.me');
        Route::post('/logout', \App\Http\Controllers\Api\Auth\LogoutController::class)->name('auth.logout');
        
        Route::post('/profile', [\App\Http\Controllers\Api\Auth\ProfileController::class, 'update'])->name('auth.profile.update');
        Route::post('/profile/password', [\App\Http\Controllers\Api\Auth\ProfileController::class, 'changePassword'])->name('auth.profile.password');
        Route::get('/profile/settings', [\App\Http\Controllers\Api\Auth\ProfileController::class, 'getSettings'])->name('auth.profile.settings.get');
        Route::post('/profile/settings', [\App\Http\Controllers\Api\Auth\ProfileController::class, 'updateSettings'])->name('auth.profile.settings.update');
    });
});

// -------------------------------------------------------------------------
// Public Job Board Endpoints
// -------------------------------------------------------------------------
Route::post('/contact', [\App\Http\Controllers\Api\ContactController::class, 'store']);
Route::post('/newsletter/subscribe', [\App\Http\Controllers\Api\NewsletterController::class, 'store']);
Route::get('/jobs',              [\App\Http\Controllers\Api\JobController::class, 'index']);
Route::get('/jobs/stats',        [\App\Http\Controllers\Api\JobController::class, 'stats']);
Route::get('/jobs/pinned',       [\App\Http\Controllers\Api\JobController::class, 'pinned']);
Route::get('/jobs/featured',     [\App\Http\Controllers\Api\JobController::class, 'featured']);
Route::get('/jobs/featured-grouped', [\App\Http\Controllers\Api\JobController::class, 'featuredGrouped']);
Route::get('/jobs/{slug}',       [\App\Http\Controllers\Api\JobController::class, 'show']);
Route::get('/jobs/{slug}/related', [\App\Http\Controllers\Api\JobController::class, 'related']);
Route::get('/blog',          [\App\Http\Controllers\Api\BlogController::class, 'index']);
Route::get('/blog/{slug}',   [\App\Http\Controllers\Api\BlogController::class, 'show']);
Route::get('/blog/{slug}/comments', [\App\Http\Controllers\Api\BlogController::class, 'comments']);
Route::post('/blog/{slug}/comments', [\App\Http\Controllers\Api\BlogController::class, 'storeComment']);
Route::post('/blog/{slug}/track', [\App\Http\Controllers\Api\BlogController::class, 'track']);
Route::get('/categories',    [\App\Http\Controllers\Api\Admin\CategoryController::class, 'index']);
Route::get('/locations',     [\App\Http\Controllers\Api\LocationController::class, 'index']);
Route::get('/countries',              [\App\Http\Controllers\Api\CountryController::class, 'index']);
Route::get('/countries/{id}/states',  [\App\Http\Controllers\Api\CountryController::class, 'states']);
Route::get('/states/{id}/cities',     [\App\Http\Controllers\Api\CountryController::class, 'cities']);
Route::get('/companies',     [\App\Http\Controllers\Api\CompanyController::class, 'index']);
Route::get('/companies/{slug}', [\App\Http\Controllers\Api\CompanyController::class, 'show']);
Route::post('/advert-requests', [\App\Http\Controllers\Api\AdvertRequestController::class, 'store']);
Route::get('/advert-slots',       [\App\Http\Controllers\Api\AdvertBookingController::class, 'slots']);
Route::get('/adverts/active',     [\App\Http\Controllers\Api\AdvertBookingController::class, 'serve']);

// Booking requires auth so user_id is never null on the transaction
Route::middleware(['auth:sanctum'])->group(function () {
    Route::post('/advert-slots/book', [\App\Http\Controllers\Api\AdvertBookingController::class, 'book']);
    Route::get('/advert-bookings/my-bookings', [\App\Http\Controllers\Api\AdvertBookingController::class, 'index']);
});

// -------------------------------------------------------------------------
// Resume Builder (Phase 8)
// -------------------------------------------------------------------------
Route::post('/resume', [\App\Http\Controllers\Api\ResumeController::class, 'store'])
    ->middleware(['auth:sanctum', 'throttle:10,1'])
    ->name('resume.store');
Route::get('/resume', [\App\Http\Controllers\Api\ResumeController::class, 'index'])
    ->middleware(['auth:sanctum'])
    ->name('resume.index');
Route::delete('/resume/{id}', [\App\Http\Controllers\Api\ResumeController::class, 'destroy'])
    ->middleware(['auth:sanctum'])
    ->name('resume.destroy');
Route::get('/resume/{id}/status', [\App\Http\Controllers\Api\ResumeController::class, 'status'])
    ->middleware('throttle:60,1')
    ->name('resume.status');
Route::get('/resume/{id}/download', [\App\Http\Controllers\Api\ResumeController::class, 'download'])
    ->middleware('throttle:30,1')
    ->name('resume.download');

Route::get('/resume-templates', [\App\Http\Controllers\Api\ResumeTemplateController::class, 'index']);
Route::get('/resume-templates/{resumeTemplate}', [\App\Http\Controllers\Api\ResumeTemplateController::class, 'show']);

// Unified Realtime Chat Routing (Both Employer & Candidate)
Route::middleware(['auth:sanctum'])->group(function () {
    Route::post('/broadcasting/auth',        [\Illuminate\Broadcasting\BroadcastController::class, 'authenticate']);
    Route::get('/conversations',             [\App\Http\Controllers\Api\MessageController::class, 'conversations']);
    Route::get('/messages/{jobId}/{userId}', [\App\Http\Controllers\Api\MessageController::class, 'index']);
    Route::post('/messages',                 [\App\Http\Controllers\Api\MessageController::class, 'store']);
    Route::delete('/messages/{id}',          [\App\Http\Controllers\Api\MessageController::class, 'destroy']);
});

// Candidate Applications (Phase 10)
Route::prefix('candidate')
    ->middleware(['auth:sanctum'])
    ->group(function () {
        Route::get('/dashboard',        \App\Http\Controllers\Api\Candidate\DashboardController::class);
        Route::get('/applications',     [\App\Http\Controllers\Api\Candidate\ApplicationController::class, 'index']);
        Route::post('/applications',    [\App\Http\Controllers\Api\Candidate\ApplicationController::class, 'store']);
        Route::get('/applications/{id}', [\App\Http\Controllers\Api\Candidate\ApplicationController::class, 'show']);
        Route::delete('/applications/{id}', [\App\Http\Controllers\Api\Candidate\ApplicationController::class, 'destroy']);

        // Saved Jobs (Phase 10 Add-on)
        Route::get('/saved-jobs', [\App\Http\Controllers\Api\Candidate\SavedJobController::class, 'index']);
        Route::post('/saved-jobs', [\App\Http\Controllers\Api\Candidate\SavedJobController::class, 'store']);
        Route::get('/saved-jobs/{jobId}/check', [\App\Http\Controllers\Api\Candidate\SavedJobController::class, 'check']);
    });

// Travel Flow (Phase 7)
Route::get('/destinations',          [\App\Http\Controllers\Api\DestinationController::class, 'index']);
Route::get('/testimonials',          [\App\Http\Controllers\Api\TestimonialController::class, 'index']);
Route::get('/destinations/{slug}',   [\App\Http\Controllers\Api\DestinationController::class, 'show']);
Route::get('/affiliates',            [\App\Http\Controllers\Api\Admin\AffiliateController::class, 'index']);
Route::get('/marketing/unsubscribe',  [\App\Http\Controllers\Api\Shared\MarketingController::class, 'unsubscribe'])
    ->name('api.marketing.unsubscribe');

// -------------------------------------------------------------------------
// Employer Endpoints (Phase 9)
// -------------------------------------------------------------------------
Route::prefix('employer')
    ->middleware(['auth:sanctum'])
    ->name('employer.')
    ->group(function () {
        // Job Management
        Route::get('/jobs/stats', [\App\Http\Controllers\Api\Employer\DashboardController::class, 'stats']);
        Route::apiResource('jobs', \App\Http\Controllers\Api\Employer\JobController::class);
        Route::get('/companies', [\App\Http\Controllers\Api\Employer\CompanyController::class, 'index']);
        Route::get('/companies/profile', [\App\Http\Controllers\Api\Employer\CompanyController::class, 'profile']);
        Route::post('/companies/profile', [\App\Http\Controllers\Api\Employer\CompanyController::class, 'updateProfile']);
        Route::get('/pricing-plans', [\App\Http\Controllers\Api\Employer\PricingController::class, 'index']);
        Route::get('/subscription', [\App\Http\Controllers\Api\Employer\PricingController::class, 'subscription']);
        Route::get('/transactions', [\App\Http\Controllers\Api\Employer\PaymentController::class, 'history']);

        // Payment Initiation
        Route::post('/payments/initialize', [\App\Http\Controllers\Api\Employer\PaymentController::class, 'initialize'])
            ->name('api.payments.initialize');
        Route::post('/payments/pay-pending', [\App\Http\Controllers\Api\Employer\PaymentController::class, 'payPending'])
            ->name('api.payments.pay-pending');

        // Job Promotions
        Route::get('/promotions/packages', [\App\Http\Controllers\Api\Employer\JobPromotionController::class, 'packages']);
        Route::get('/promotions/active', [\App\Http\Controllers\Api\Employer\JobPromotionController::class, 'active']);
        Route::post('/promotions/initiate', [\App\Http\Controllers\Api\Employer\JobPromotionController::class, 'initiate']);

        // ATS / Application Management
        Route::get('/jobs/{job}/applications', [\App\Http\Controllers\Api\Employer\ApplicationController::class, 'index']);
        Route::get('/applications/{id}',       [\App\Http\Controllers\Api\Employer\ApplicationController::class, 'show']);
        Route::patch('/applications/{id}',     [\App\Http\Controllers\Api\Employer\ApplicationController::class, 'update']);
        Route::delete('/applications/{id}',    [\App\Http\Controllers\Api\Employer\ApplicationController::class, 'destroy']);
    });

// -------------------------------------------------------------------------
// Admin Endpoints (Sanctum + EnsureAdmin)
// -------------------------------------------------------------------------
Route::prefix('admin')
    ->middleware(['auth:sanctum', \App\Http\Middleware\EnsureAdmin::class])
    ->name('admin.')
    ->group(function () {
        Route::get('/analytics/overview', [\App\Http\Controllers\Api\Admin\DashboardController::class, 'stats']);
        Route::get('/analytics/audience', [\App\Http\Controllers\Api\Admin\AnalyticsController::class, 'audienceMetrics']);
        Route::get('/analytics/recruitment', [\App\Http\Controllers\Api\Admin\AnalyticsController::class, 'recruitmentStats']);
        Route::get('/analytics/users', [\App\Http\Controllers\Api\Admin\AnalyticsController::class, 'userStats']);
        Route::get('/analytics/revenue', [\App\Http\Controllers\Api\Admin\AnalyticsController::class, 'revenueStats']);
        Route::get('/analytics/blog', [\App\Http\Controllers\Api\Admin\AnalyticsController::class, 'blogStats']);
        Route::get('/analytics/resume', [\App\Http\Controllers\Api\Admin\AnalyticsController::class, 'resumeStats']);
        Route::get('/analytics/geo', [\App\Http\Controllers\Api\Admin\AnalyticsController::class, 'geoStats']);
        Route::apiResource('ai-providers',     \App\Http\Controllers\Api\Admin\AiProviderController::class);
        Route::get('/scraping-sources/sessions', [\App\Http\Controllers\Api\Admin\ScrapingSourceController::class, 'getSessions']);
        Route::delete('/scraping-sources/sessions/{id}', [\App\Http\Controllers\Api\Admin\ScrapingSourceController::class, 'destroySession']);
        Route::post('/scraping-sources/trigger', [\App\Http\Controllers\Api\Admin\ScrapingSourceController::class, 'trigger']);
        Route::apiResource('scraping-sources', \App\Http\Controllers\Api\Admin\ScrapingSourceController::class);
        Route::apiResource('api-sources',      \App\Http\Controllers\Api\Admin\ApiSourceController::class);
        Route::apiResource('categories',       \App\Http\Controllers\Api\Admin\CategoryController::class);
        Route::post('/blogs/fetch',            [\App\Http\Controllers\Api\Admin\BlogController::class, 'triggerFetch']);
        Route::get('/blogs/sessions',         [\App\Http\Controllers\Api\Admin\BlogController::class, 'getSessions']);
        Route::delete('/blogs/sessions/{id}', [\App\Http\Controllers\Api\Admin\BlogController::class, 'destroySession']);
        Route::post('/blogs/ai-rewrite',       [\App\Http\Controllers\Api\Admin\BlogController::class, 'aiRewrite']);
        Route::apiResource('blogs',            \App\Http\Controllers\Api\Admin\BlogController::class);
        Route::apiResource('authors',          \App\Http\Controllers\Api\Admin\AuthorController::class);

        Route::get('/blog-comments', [\App\Http\Controllers\Api\Admin\BlogCommentController::class, 'index']);
        Route::post('/blog-comments/{id}/approve', [\App\Http\Controllers\Api\Admin\BlogCommentController::class, 'approve']);
        Route::delete('/blog-comments/{id}', [\App\Http\Controllers\Api\Admin\BlogCommentController::class, 'destroy']);

        Route::get('/contacts', [\App\Http\Controllers\Api\Admin\ContactMessageController::class, 'index']);
        Route::delete('/contacts/{id}', [\App\Http\Controllers\Api\Admin\ContactMessageController::class, 'destroy']);
        Route::get('/newsletter-subscribers', [\App\Http\Controllers\Api\Admin\NewsletterSubscriberController::class, 'index']);
        Route::delete('/newsletter-subscribers/{id}', [\App\Http\Controllers\Api\Admin\NewsletterSubscriberController::class, 'destroy']);

        Route::post('/pricing-plans/{id}/set-default', [\App\Http\Controllers\Api\Admin\PricingPlanController::class, 'setDefault']);
        Route::apiResource('pricing-plans',    \App\Http\Controllers\Api\Admin\PricingPlanController::class);
        Route::apiResource('job-promotion-packages', \App\Http\Controllers\Api\Admin\JobPromotionPackageController::class);
        Route::apiResource('payment-gateways', \App\Http\Controllers\Api\Admin\PaymentGatewayController::class);
        Route::apiResource('advert-slots',     \App\Http\Controllers\Api\Admin\AdvertSlotController::class);
        Route::post('/advert-bookings/{id}/approve', [\App\Http\Controllers\Api\Admin\AdvertBookingController::class, 'approve']);
        Route::post('/advert-bookings/{id}/reject', [\App\Http\Controllers\Api\Admin\AdvertBookingController::class, 'reject']);
        Route::post('/advert-bookings/{id}/deactivate', [\App\Http\Controllers\Api\Admin\AdvertBookingController::class, 'deactivate']);
        Route::apiResource('advert-bookings',  \App\Http\Controllers\Api\Admin\AdvertBookingController::class);
        Route::post('/email-campaigns/test-send', [\App\Http\Controllers\Api\Admin\EmailCampaignController::class, 'testSend']);
        Route::post('/email-campaigns/{id}/send', [\App\Http\Controllers\Api\Admin\EmailCampaignController::class, 'sendCampaign']);
        Route::apiResource('email-campaigns',  \App\Http\Controllers\Api\Admin\EmailCampaignController::class);
        Route::apiResource('jobs',             \App\Http\Controllers\Api\Admin\JobController::class);
        Route::apiResource('countries',        \App\Http\Controllers\Api\Admin\CountryController::class);
        Route::apiResource('states',           \App\Http\Controllers\Api\Admin\StateController::class);
        Route::apiResource('cities',           \App\Http\Controllers\Api\Admin\CityController::class);
        Route::apiResource('companies',        \App\Http\Controllers\Api\Admin\CompanyController::class);
        
        // Travel & Affiliate (Phase 7)
        Route::apiResource('destinations',     \App\Http\Controllers\Api\Admin\DestinationController::class);
        Route::apiResource('testimonials',     \App\Http\Controllers\Api\Admin\TestimonialController::class);
        Route::apiResource('affiliates',       \App\Http\Controllers\Api\Admin\AffiliateController::class);
        Route::apiResource('resume-templates', \App\Http\Controllers\Api\Admin\ResumeTemplateController::class);
        
        Route::post('/admins/{admin}/toggle-verification', [\App\Http\Controllers\Api\Admin\AdminController::class, 'toggleVerification']);
        Route::post('/admins/{admin}/toggle-suspension',   [\App\Http\Controllers\Api\Admin\AdminController::class, 'toggleSuspension']);
        Route::apiResource('admins', \App\Http\Controllers\Api\Admin\AdminController::class);

        Route::post('/candidates/{candidate}/toggle-verification', [\App\Http\Controllers\Api\Admin\CandidateController::class, 'toggleVerification']);
        Route::post('/candidates/{candidate}/toggle-suspension',   [\App\Http\Controllers\Api\Admin\CandidateController::class, 'toggleSuspension']);
        Route::apiResource('candidates', \App\Http\Controllers\Api\Admin\CandidateController::class);

        Route::post('/employers/{employer}/toggle-verification', [\App\Http\Controllers\Api\Admin\EmployerController::class, 'toggleVerification']);
        Route::post('/employers/{employer}/toggle-suspension',   [\App\Http\Controllers\Api\Admin\EmployerController::class, 'toggleSuspension']);
        Route::apiResource('employers', \App\Http\Controllers\Api\Admin\EmployerController::class);
        Route::apiResource('advert-requests', \App\Http\Controllers\Api\Admin\AdvertRequestController::class);
        
        Route::get('/settings', [\App\Http\Controllers\Api\Admin\SettingController::class, 'index']);
        Route::post('/settings', [\App\Http\Controllers\Api\Admin\SettingController::class, 'update']);
        Route::post('/settings/seed', [\App\Http\Controllers\Api\Admin\SettingController::class, 'seed']);
        
        Route::get('/logs', [\App\Http\Controllers\Api\Admin\LogController::class, 'index']);
        Route::post('/logs/clear', [\App\Http\Controllers\Api\Admin\LogController::class, 'clear']);

        Route::get('/social/linkedin/config', [\App\Http\Controllers\Api\Admin\SocialMediaController::class, 'getLinkedinConfig']);
        Route::post('/social/linkedin/callback', [\App\Http\Controllers\Api\Admin\SocialMediaController::class, 'handleLinkedinCallback']);
        
        Route::get('/social/accounts', [\App\Http\Controllers\Api\Admin\SocialMediaController::class, 'getAccounts']);
        Route::post('/social/token', [\App\Http\Controllers\Api\Admin\SocialMediaController::class, 'saveToken']);
        Route::post('/social/sync', [\App\Http\Controllers\Api\Admin\SocialMediaController::class, 'syncAccounts']);
        Route::post('/social/share', [\App\Http\Controllers\Api\Admin\SocialMediaController::class, 'share']);
        Route::delete('/social/schedule/{id}', [\App\Http\Controllers\Api\Admin\SocialMediaController::class, 'deleteSchedule']);
    });

// Page Views Analytics routes
use App\Http\Controllers\Api\AnalyticsController as PageViewAnalytics;
Route::post('/analytics/pageview', [PageViewAnalytics::class, 'track']);
Route::post('/analytics/broadcasting/auth', [PageViewAnalytics::class, 'broadcastingAuth']);
Route::get('/admin/analytics/stats', [PageViewAnalytics::class, 'stats']);
