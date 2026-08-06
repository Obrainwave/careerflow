<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AnalyticsController as PageViewAnalytics;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');


Route::post('/ingest', [\App\Http\Controllers\Api\IngestController::class, 'store'])->name('api.ingest.store');
Route::post('/analytics/vitals', [\App\Http\Controllers\Api\AnalyticsController::class, 'logVital']);
Route::get('/currency/detect', function (Request $request, \App\Services\CurrencyService $currencyService) {
    $currency = $currencyService->detectCurrency($request);
    $visitorCurrency = $currencyService->detectVisitorCurrency($request);
    return response()->json([
        'currency' => $currency,
        'visitor_currency' => $visitorCurrency,
        'gateways' => $currencyService->getGateways($currency)
    ]);
});

Route::get('/payments/callback/{gateway}', [\App\Http\Controllers\Api\Employer\PaymentController::class, 'callback'])
    ->name('api.payments.callback');

// Employer Report Public Routes
Route::get('/employer-report/unsubscribe/{token}', [\App\Http\Controllers\Api\EmployerReportController::class, 'unsubscribe']);
Route::get('/employer-report/claim/{token}', [\App\Http\Controllers\Api\EmployerReportController::class, 'claimInfo']);
Route::post('/employer-report/claim/{token}', [\App\Http\Controllers\Api\EmployerReportController::class, 'completeClaim']);

// -------------------------------------------------------------------------
// Auth Routes (rate-limited to 5 req/min on login, 3/min on register)
// -------------------------------------------------------------------------
Route::prefix('auth')->group(function () {
    Route::post('/login', \App\Http\Controllers\Api\Auth\LoginController::class)
        ->middleware('throttle:5,1')
        ->name('auth.login');

    Route::post('/register', \App\Http\Controllers\Api\Auth\RegisterController::class)
        ->middleware('throttle:3,1')
        ->name('auth.register');

    Route::post('/verify', [\App\Http\Controllers\Api\Auth\VerificationController::class, 'verify'])->name('auth.verify');
    Route::post('/resend-verification', [\App\Http\Controllers\Api\Auth\VerificationController::class, 'resend'])->name('auth.resend');

    Route::post('/forgot-password', [\App\Http\Controllers\Api\Auth\ForgotPasswordController::class, 'sendOtp'])->name('auth.forgot-password');
    Route::post('/reset-password', [\App\Http\Controllers\Api\Auth\ForgotPasswordController::class, 'resetPassword'])->name('auth.reset-password');

    // Social Login Routes
    Route::get('/social/redirect/{provider}', [\App\Http\Controllers\Api\Auth\SocialAuthController::class, 'redirect'])->name('auth.social.redirect');
    Route::get('/social/callback/{provider}', [\App\Http\Controllers\Api\Auth\SocialAuthController::class, 'callback'])->name('auth.social.callback');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', \App\Http\Controllers\Api\Auth\MeController::class)->name('auth.me');
        Route::post('/logout', \App\Http\Controllers\Api\Auth\LogoutController::class)->name('auth.logout');

        // Notifications
        Route::get('/notifications', [\App\Http\Controllers\Api\NotificationController::class, 'index']);
        Route::get('/notifications/unread-count', [\App\Http\Controllers\Api\NotificationController::class, 'unreadCount']);
        Route::post('/notifications/mark-all-read', [\App\Http\Controllers\Api\NotificationController::class, 'markAllAsRead']);
        Route::post('/notifications/{id}/read', [\App\Http\Controllers\Api\NotificationController::class, 'markAsRead']);
        Route::delete('/notifications/clear-all', [\App\Http\Controllers\Api\NotificationController::class, 'clearAll']);
        Route::delete('/notifications/{id}', [\App\Http\Controllers\Api\NotificationController::class, 'destroy']);

        Route::post('/profile', [\App\Http\Controllers\Api\Auth\ProfileController::class, 'update'])->name('auth.profile.update');
        Route::post('/profile/password', [\App\Http\Controllers\Api\Auth\ProfileController::class, 'changePassword'])->name('auth.profile.password');
        Route::get('/profile/settings', [\App\Http\Controllers\Api\Auth\ProfileController::class, 'getSettings'])->name('auth.profile.settings.get');
        Route::post('/profile/settings', [\App\Http\Controllers\Api\Auth\ProfileController::class, 'updateSettings'])->name('auth.profile.settings.update');
    });
});

// -------------------------------------------------------------------------
// Author Endpoints (Phase 3)
// -------------------------------------------------------------------------
Route::post('/author/register', \App\Http\Controllers\Api\Auth\AuthorRegisterController::class)
    ->middleware('throttle:3,1')
    ->name('author.register');

Route::prefix('author')
    ->middleware(['auth:sanctum', 'author'])
    ->name('author.')
    ->group(function () {

        // Profile — accessible without profile completion or approval
        Route::get('/profile', [\App\Http\Controllers\Api\Author\ProfileController::class, 'show']);
        Route::post('/profile', [\App\Http\Controllers\Api\Author\ProfileController::class, 'update']);

        // Payment info — accessible without profile completion
        Route::get('/payment-info', [\App\Http\Controllers\Api\Author\PaymentInfoController::class, 'show']);
        Route::post('/payment-info', [\App\Http\Controllers\Api\Author\PaymentInfoController::class, 'update']);

        // Dashboard — requires profile complete
        Route::middleware('author.profile')->group(function () {
            Route::get('/dashboard', [\App\Http\Controllers\Api\Author\DashboardController::class, 'index']);
            Route::get('/wallet', [\App\Http\Controllers\Api\Author\WalletController::class, 'summary']);
            Route::get('/wallet/transactions', [\App\Http\Controllers\Api\Author\WalletController::class, 'transactions']);
            Route::get('/payments', [\App\Http\Controllers\Api\Author\WalletController::class, 'paymentHistory']);
            Route::get('/analytics', [\App\Http\Controllers\Api\Author\AnalyticsController::class, 'index']);
            Route::get('/submissions', [\App\Http\Controllers\Api\Author\SubmissionController::class, 'index']);
            Route::get('/submissions/draft', [\App\Http\Controllers\Api\Author\SubmissionController::class, 'draft']);
            Route::get('/submissions/{id}', [\App\Http\Controllers\Api\Author\SubmissionController::class, 'show']);

            // Approved authors only
            Route::middleware('author.approved')->group(function () {
                Route::get('/topics', [\App\Http\Controllers\Api\Author\TopicController::class, 'index']);
                Route::post('/topics/{id}/select', [\App\Http\Controllers\Api\Author\TopicController::class, 'select']);
                Route::get('/tags', [\App\Http\Controllers\Api\Author\SubmissionController::class, 'tags']);
                Route::post('/submissions', [\App\Http\Controllers\Api\Author\SubmissionController::class, 'store']);
            });
        });
    });

// Qualified view tracking — public, no auth
Route::post('/author/posts/{blogPostId}/view-event', \App\Http\Controllers\Api\Author\QualifiedViewController::class)
    ->middleware('throttle:30,1');

// -------------------------------------------------------------------------
// Public Job Board Endpoints
// -------------------------------------------------------------------------
Route::get('/public-jobs/{companySlug}/{jobSlug}', [\App\Http\Controllers\Api\PublicJobController::class, 'show']);
Route::post('/public-jobs/{companySlug}/{jobSlug}/apply', [\App\Http\Controllers\Api\PublicJobController::class, 'apply']);

Route::post('/contact', [\App\Http\Controllers\Api\ContactController::class, 'store']);
Route::post('/newsletter/subscribe', [\App\Http\Controllers\Api\NewsletterController::class, 'store']);
Route::get('/jobs', [\App\Http\Controllers\Api\JobController::class, 'index']);
Route::get('/jobs/stats', [\App\Http\Controllers\Api\JobController::class, 'stats']);
Route::get('/jobs/pinned', [\App\Http\Controllers\Api\JobController::class, 'pinned']);
Route::get('/jobs/featured', [\App\Http\Controllers\Api\JobController::class, 'featured']);
Route::get('/jobs/featured-grouped', [\App\Http\Controllers\Api\JobController::class, 'featuredGrouped']);
Route::get('/jobs/latest-grouped', [\App\Http\Controllers\Api\JobController::class, 'latestGrouped']);
Route::get('/jobs/{slug}', [\App\Http\Controllers\Api\JobController::class, 'show']);
Route::get('/jobs/{slug}/related', [\App\Http\Controllers\Api\JobController::class, 'related']);
// Fast global typeahead — no AI/embeddings, single request for header dropdown
Route::get('/search', \App\Http\Controllers\Api\GlobalSearchController::class);
Route::get('/blog', [\App\Http\Controllers\Api\BlogController::class, 'index']);
Route::get('/blog/{slug}', [\App\Http\Controllers\Api\BlogController::class, 'show']);
Route::get('/blog/{slug}/related', [\App\Http\Controllers\Api\BlogController::class, 'related']);
Route::get('/blog/{slug}/adjacent', [\App\Http\Controllers\Api\BlogController::class, 'adjacent']);
Route::get('/blog/{slug}/comments', [\App\Http\Controllers\Api\BlogController::class, 'comments']);
Route::post('/blog/{slug}/comments', [\App\Http\Controllers\Api\BlogController::class, 'storeComment']);
Route::post('/blog/{slug}/track', [\App\Http\Controllers\Api\BlogController::class, 'track']);

Route::get('/interview-packs', [\App\Http\Controllers\Api\InterviewPackController::class, 'index']);
Route::get('/interview-packs/{slug}', [\App\Http\Controllers\Api\InterviewPackController::class, 'show']);
Route::get('/interview-packs/{slug}/related', [\App\Http\Controllers\Api\InterviewPackController::class, 'related']);

Route::get('/categories', [\App\Http\Controllers\Api\Admin\CategoryController::class, 'index']);
Route::get('/locations', [\App\Http\Controllers\Api\LocationController::class, 'index']);
Route::get('/countries', [\App\Http\Controllers\Api\CountryController::class, 'index']);
Route::get('/countries/{id}/states', [\App\Http\Controllers\Api\CountryController::class, 'states']);
Route::get('/states/{id}/cities', [\App\Http\Controllers\Api\CountryController::class, 'cities']);
Route::get('/companies', [\App\Http\Controllers\Api\CompanyController::class, 'index']);
Route::get('/companies/{slug}', [\App\Http\Controllers\Api\CompanyController::class, 'show']);
Route::get('/companies/{slug}/reviews', [\App\Http\Controllers\Api\CompanyReviewController::class, 'index']);
Route::get('/companies/{slug}/unfollow', [\App\Http\Controllers\Api\CompanyFollowerController::class, 'directUnfollow']);
Route::post('/advert-requests', [\App\Http\Controllers\Api\AdvertRequestController::class, 'store']);
Route::get('/advert-slots', [\App\Http\Controllers\Api\AdvertBookingController::class, 'slots']);
Route::get('/adverts/active', [\App\Http\Controllers\Api\AdvertBookingController::class, 'serve']);
Route::get('/ad-codes', [\App\Http\Controllers\Api\Admin\AdCodeController::class, 'serve'])->middleware('throttle:60,1');
Route::get('/sitemap-urls', [\App\Http\Controllers\Api\SitemapController::class, 'index']);

// Booking requires auth so user_id is never null on the transaction
Route::middleware(['auth:sanctum'])->group(function () {
    Route::get('/companies/{slug}/follow/status', [\App\Http\Controllers\Api\CompanyFollowerController::class, 'status']);
    Route::post('/companies/{slug}/follow', [\App\Http\Controllers\Api\CompanyFollowerController::class, 'toggleFollow']);
    Route::post('/companies/{slug}/reviews', [\App\Http\Controllers\Api\CompanyReviewController::class, 'store']);
    Route::post('/advert-slots/book', [\App\Http\Controllers\Api\AdvertBookingController::class, 'book']);
    Route::get('/advert-bookings/my-bookings', [\App\Http\Controllers\Api\AdvertBookingController::class, 'index']);
    
    // Admin-Sourced Jobs Contact Reveal
    Route::post('/admin-sourced-jobs/{job}/reveal-contact', [\App\Http\Controllers\Api\AdminContactRevealController::class, 'reveal']);
});

// -------------------------------------------------------------------------
// Resume Builder (Phase 8)
// -------------------------------------------------------------------------

Route::get('/resume', [\App\Http\Controllers\Api\ResumeController::class, 'index'])
    ->middleware(['auth:sanctum'])
    ->name('resume.index');
Route::post('/resume/save', [\App\Http\Controllers\Api\ResumeController::class, 'store'])
    ->middleware(['auth:sanctum', 'throttle:10,1'])
    ->name('resume.store');
Route::post('/resume/parse', [\App\Http\Controllers\Api\ResumeController::class, 'parse'])
    ->middleware(['auth:sanctum', 'throttle:5,1'])
    ->name('resume.parse');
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
    Route::post('/broadcasting/auth', [\Illuminate\Broadcasting\BroadcastController::class, 'authenticate']);
    Route::get('/conversations', [\App\Http\Controllers\Api\MessageController::class, 'conversations']);
    Route::get('/messages/unread-count', [\App\Http\Controllers\Api\MessageController::class, 'unreadCount']);
    Route::get('/messages/{jobId}/{userId}', [\App\Http\Controllers\Api\MessageController::class, 'index']);
    Route::post('/messages', [\App\Http\Controllers\Api\MessageController::class, 'store']);
    Route::delete('/messages/{id}', [\App\Http\Controllers\Api\MessageController::class, 'destroy']);
});

// Candidate Applications (Phase 10)
Route::prefix('candidate')
    ->middleware(['auth:sanctum'])
    ->group(function () {
        Route::get('/dashboard', \App\Http\Controllers\Api\Candidate\DashboardController::class);
        Route::get('/applications', [\App\Http\Controllers\Api\Candidate\ApplicationController::class, 'index']);
        Route::post('/applications', [\App\Http\Controllers\Api\Candidate\ApplicationController::class, 'store'])
            ->middleware('feature:max_applicants_per_job,limit');
        Route::get('/applications/{id}', [\App\Http\Controllers\Api\Candidate\ApplicationController::class, 'show']);
        Route::delete('/applications/{id}', [\App\Http\Controllers\Api\Candidate\ApplicationController::class, 'destroy']);
        Route::get('/applications/{id}/timeline', [\App\Http\Controllers\Api\Candidate\ApplicationController::class, 'timeline'])
            ->name('candidate.application.timeline');

        // Offer Letters
        Route::get('/applications/{id}/offer', [\App\Http\Controllers\Api\Candidate\OfferLetterController::class, 'show']);
        Route::post('/applications/{id}/offer/respond', [\App\Http\Controllers\Api\Candidate\OfferLetterController::class, 'respond']);

        // Saved Jobs (Phase 10 Add-on)
        Route::get('/saved-jobs', [\App\Http\Controllers\Api\Candidate\SavedJobController::class, 'index']);
        Route::post('/saved-jobs', [\App\Http\Controllers\Api\Candidate\SavedJobController::class, 'store']);
        Route::get('/saved-jobs/{jobId}/check', [\App\Http\Controllers\Api\Candidate\SavedJobController::class, 'check']);

        // Assessment Attempts (Phase 3)
        Route::post('/attempts', [\App\Http\Controllers\Api\Candidate\AttemptController::class, 'start']);
        Route::get('/attempts/{id}', [\App\Http\Controllers\Api\Candidate\AttemptController::class, 'show']);
        Route::post('/attempts/{id}/submit', [\App\Http\Controllers\Api\Candidate\AttemptController::class, 'submit']);
        Route::patch('/attempts/{id}/answer', [\App\Http\Controllers\Api\Candidate\AttemptController::class, 'saveAnswer']);
        Route::post('/attempts/{id}/run-code', [\App\Http\Controllers\Api\Candidate\AttemptController::class, 'runCode'])
            ->middleware('throttle:5,1');

        // Proctoring API
        Route::post('/applications/{id}/attempt/{attemptId}/proctor/snapshot', [\App\Http\Controllers\Api\Candidate\ProctoringController::class, 'snapshot']);
        Route::post('/applications/{id}/attempt/{attemptId}/proctor/chunk', [\App\Http\Controllers\Api\Candidate\ProctoringController::class, 'chunk']);
        Route::post('/applications/{id}/attempt/{attemptId}/proctor/event', [\App\Http\Controllers\Api\Candidate\ProctoringController::class, 'event']);

        // Assessment Error Reporting
        Route::post('/assessment-errors', [\App\Http\Controllers\Api\Candidate\AssessmentErrorReportController::class, 'store']);

        // Personal Application Tracker
        Route::get('/tracker/stats', [\App\Http\Controllers\Api\Candidate\TrackedApplicationController::class, 'stats']);
        Route::get('/tracker/export', [\App\Http\Controllers\Api\Candidate\TrackedApplicationController::class, 'export']);
        Route::apiResource('/tracker', \App\Http\Controllers\Api\Candidate\TrackedApplicationController::class)->except(['show']);

        // Interview Preparation Hub
        Route::get('/prep-assessments', [\App\Http\Controllers\Api\Candidate\AssessmentController::class, 'index']);
        Route::get('/prep-assessments/{id}', [\App\Http\Controllers\Api\Candidate\AssessmentController::class, 'show']);
        Route::post('/prep-assessments/{id}/start', [\App\Http\Controllers\Api\Candidate\AssessmentController::class, 'start']);
        Route::get('/prep-attempts/history', [\App\Http\Controllers\Api\Candidate\AssessmentController::class, 'history']);
        Route::get('/prep-attempts/{id}', [\App\Http\Controllers\Api\Candidate\AssessmentController::class, 'showAttempt']);
        Route::patch('/prep-attempts/{id}/answer', [\App\Http\Controllers\Api\Candidate\AssessmentController::class, 'saveAnswer']);
        Route::post('/prep-attempts/{id}/submit', [\App\Http\Controllers\Api\Candidate\AssessmentController::class, 'submit']);
    });

// Travel Flow (Phase 7)
Route::get('/destinations', [\App\Http\Controllers\Api\DestinationController::class, 'index']);
Route::get('/testimonials', [\App\Http\Controllers\Api\TestimonialController::class, 'index']);
Route::get('/destinations/{slug}', [\App\Http\Controllers\Api\DestinationController::class, 'show']);
Route::get('/destinations/{slug}/adjacent', [\App\Http\Controllers\Api\DestinationController::class, 'adjacent']);
Route::post('/destinations/{slug}/track', [\App\Http\Controllers\Api\DestinationController::class, 'track']);
Route::get('/affiliates', [\App\Http\Controllers\Api\Admin\AffiliateController::class, 'index']);
Route::get('/marketing/unsubscribe', [\App\Http\Controllers\Api\Shared\MarketingController::class, 'unsubscribe'])
    ->name('api.marketing.unsubscribe');

// -------------------------------------------------------------------------
// Employer Endpoints (Phase 9)
// -------------------------------------------------------------------------
Route::prefix('employer')
    ->middleware(['auth:sanctum'])
    ->name('employer.')
    ->group(function () {
        // API Keys
        Route::get('/api-keys', [\App\Http\Controllers\Api\Employer\ApiKeyController::class, 'index']);
        Route::post('/api-keys', [\App\Http\Controllers\Api\Employer\ApiKeyController::class, 'store']);
        Route::delete('/api-keys/{id}', [\App\Http\Controllers\Api\Employer\ApiKeyController::class, 'destroy']);

        // Job Management
        Route::get('/jobs/stats', [\App\Http\Controllers\Api\Employer\DashboardController::class, 'stats']);
        Route::post('jobs', [\App\Http\Controllers\Api\Employer\JobController::class, 'store'])->middleware('feature:max_job_posts,limit');
        Route::apiResource('jobs', \App\Http\Controllers\Api\Employer\JobController::class)->except(['store']);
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

        // Pipeline Management
        Route::apiResource('pipelines', \App\Http\Controllers\Api\Employer\PipelineController::class);
        Route::post('/pipelines/{pipeline}/duplicate', [\App\Http\Controllers\Api\Employer\PipelineController::class, 'duplicate']);
        Route::post('/pipelines/{pipeline}/stages', [\App\Http\Controllers\Api\Employer\PipelineController::class, 'storeStage']);
        Route::put('/pipelines/{pipeline}/stages/{stage}', [\App\Http\Controllers\Api\Employer\PipelineController::class, 'updateStage']);
        Route::delete('/pipelines/{pipeline}/stages/{stage}', [\App\Http\Controllers\Api\Employer\PipelineController::class, 'destroyStage']);
        Route::post('/pipelines/{pipeline}/stages-reorder', [\App\Http\Controllers\Api\Employer\PipelineController::class, 'reorderStages']);

        // ATS / Application Management
        Route::get('/jobs/{job}/applications', [\App\Http\Controllers\Api\Employer\ApplicationController::class, 'index']);
        Route::get('/jobs/{job}/activity-logs', [\App\Http\Controllers\Api\Employer\ApplicationController::class, 'jobActivityLogs']);
        Route::get('/applications/{id}', [\App\Http\Controllers\Api\Employer\ApplicationController::class, 'show']);
        Route::patch('/applications/{id}', [\App\Http\Controllers\Api\Employer\ApplicationController::class, 'update']);
        Route::delete('/applications/{id}', [\App\Http\Controllers\Api\Employer\ApplicationController::class, 'destroy']);
        Route::post('/applications/{id}/retry-ai-scoring', [\App\Http\Controllers\Api\Employer\AiScoringController::class, 'retry']);
        Route::get('/applications/{id}/timeline', [\App\Http\Controllers\Api\Employer\ApplicationController::class, 'timeline'])
            ->name('employer.application.timeline');

        // ATS Analytics (Phase 8)
        Route::get('/analytics', [\App\Http\Controllers\Api\Employer\AnalyticsController::class, 'index'])
            ->middleware('feature:advanced_analytics');

        // Team Collaboration & Offer Letters
        Route::post('/applications/{id}/notes', [\App\Http\Controllers\Api\Shared\NoteController::class, 'store']);
        Route::put('/applications/{id}/notes/{noteId}', [\App\Http\Controllers\Api\Shared\NoteController::class, 'update']);
        Route::delete('/applications/{id}/notes/{noteId}', [\App\Http\Controllers\Api\Shared\NoteController::class, 'destroy']);

        Route::post('/applications/{id}/ratings', [\App\Http\Controllers\Api\Shared\RatingController::class, 'store']);
        Route::delete('/applications/{id}/ratings/{ratingId}', [\App\Http\Controllers\Api\Shared\RatingController::class, 'destroy']);

        Route::get('/applications/{id}/offer', [\App\Http\Controllers\Api\Employer\OfferLetterController::class, 'show']);
        Route::delete('/applications/{id}/offer', [\App\Http\Controllers\Api\Employer\OfferLetterController::class, 'destroy']);
        Route::get('/applications/{id}/offer/download', [\App\Http\Controllers\Api\Employer\OfferLetterController::class, 'download']);
        Route::get('/applications/{id}/offer/preview', [\App\Http\Controllers\Api\Employer\OfferLetterController::class, 'preview']);
        Route::post('/applications/{id}/offer/draft', [\App\Http\Controllers\Api\Employer\OfferLetterController::class, 'draft'])->middleware('feature:offer_letters');
        Route::post('/applications/{id}/offer/issue', [\App\Http\Controllers\Api\Employer\OfferLetterController::class, 'issue'])->middleware('feature:offer_letters');
        Route::post('/applications/{id}/offer/resend', [\App\Http\Controllers\Api\Employer\OfferLetterController::class, 'resend'])->middleware('feature:offer_letters');

        // ATS Phase 3 - Question Bank & Assessments
        Route::post('question-groups', [\App\Http\Controllers\Api\Employer\QuestionGroupController::class, 'store'])->middleware('feature:question_bank');
        Route::apiResource('question-groups', \App\Http\Controllers\Api\Employer\QuestionGroupController::class)->except(['store']);
        Route::get('/assessment-questions/stats', [\App\Http\Controllers\Api\Employer\AssessmentQuestionController::class, 'stats']);
        Route::post('assessment-questions', [\App\Http\Controllers\Api\Employer\AssessmentQuestionController::class, 'store'])->middleware('feature:max_question_bank,limit');
        Route::apiResource('assessment-questions', \App\Http\Controllers\Api\Employer\AssessmentQuestionController::class)->except(['store']);
        Route::apiResource('assessments', \App\Http\Controllers\Api\Employer\AssessmentController::class);

        // Attempt Reviews
        Route::get('/attempts', [\App\Http\Controllers\Api\Employer\AttemptReviewController::class, 'index']);
        Route::get('/attempts/{id}', [\App\Http\Controllers\Api\Employer\AttemptReviewController::class, 'show']);
        Route::post('/attempts/{id}/answers/{answerId}/grade', [\App\Http\Controllers\Api\Employer\AttemptReviewController::class, 'gradeAnswer']);

        // Proctoring Review (Phase 5)
        Route::get('/jobs/{job}/proctoring', [\App\Http\Controllers\Api\Employer\ProctoringReviewController::class, 'index']);
        Route::get('/attempts/{id}/proctoring/monitor', [\App\Http\Controllers\Api\Employer\ProctoringReviewController::class, 'monitor']);
        Route::get('/proctoring/files/{eventId}', [\App\Http\Controllers\Api\Employer\ProctoringReviewController::class, 'serveFile']);
        Route::post('/attempts/{id}/proctoring/force-submit', [\App\Http\Controllers\Api\Employer\ProctoringReviewController::class, 'forceSubmit']);
        Route::post('/attempts/{id}/proctoring/flag', [\App\Http\Controllers\Api\Employer\ProctoringReviewController::class, 'flag']);

        // Candidate Management
        Route::get('/candidates', [\App\Http\Controllers\Api\Employer\CandidateManagementController::class, 'index']);
        Route::get('/followers', [\App\Http\Controllers\Api\Employer\FollowersController::class, 'index']);
        Route::post('/followers/{id}/score', [\App\Http\Controllers\Api\Employer\FollowersController::class, 'scoreCandidate']);
        Route::post('/candidates', [\App\Http\Controllers\Api\Employer\CandidateManagementController::class, 'store'])
            ->middleware('feature:max_applicants_per_job,limit');
        Route::post('/candidates/import', [\App\Http\Controllers\Api\Employer\CandidateManagementController::class, 'import'])
            ->middleware('feature:max_applicants_per_job,limit');
        Route::get('/candidates/export', [\App\Http\Controllers\Api\Employer\CandidateManagementController::class, 'export']);
        Route::get('/candidates/template', [\App\Http\Controllers\Api\Employer\CandidateManagementController::class, 'downloadTemplate']);
        Route::delete('/candidates/{id}', [\App\Http\Controllers\Api\Employer\CandidateManagementController::class, 'destroy']);

        // Interviewers (Phase 6)
        Route::patch('/interviewers/{id}/reset-password', [\App\Http\Controllers\Api\Employer\InterviewerController::class, 'updatePassword']);
        Route::post('/interviewers', [\App\Http\Controllers\Api\Employer\InterviewerController::class, 'store'])
            ->middleware('feature:interviewer_limit,limit');
        Route::apiResource('interviewers', \App\Http\Controllers\Api\Employer\InterviewerController::class)->except(['store', 'show']);

        // Interviews (Phase 6)
        Route::get('/interviews', [\App\Http\Controllers\Api\Employer\InterviewController::class, 'index']);
        Route::get('/interviews/{id}', [\App\Http\Controllers\Api\Employer\InterviewController::class, 'show']);
        Route::get('/jobs/{job}/applications/{app}/interviews', [\App\Http\Controllers\Api\Employer\InterviewController::class, 'applicationInterviews']);
        Route::post('/jobs/{job}/applications/{app}/interviews', [\App\Http\Controllers\Api\Employer\InterviewController::class, 'store']);
        Route::put('/jobs/{job}/applications/{app}/interviews/{id}', [\App\Http\Controllers\Api\Employer\InterviewController::class, 'update']);
        Route::delete('/jobs/{job}/applications/{app}/interviews/{id}', [\App\Http\Controllers\Api\Employer\InterviewController::class, 'destroy']);
        Route::post('/jobs/{job}/applications/{app}/interviews/{id}/complete', [\App\Http\Controllers\Api\Employer\InterviewController::class, 'complete']);
        Route::post('/jobs/{job}/applications/{app}/interviews/{id}/remind', [\App\Http\Controllers\Api\Employer\InterviewController::class, 'remind']);
    });

// -------------------------------------------------------------------------
// Interviewer Endpoints (Phase 6)
// -------------------------------------------------------------------------
Route::prefix('interviewer')
    ->middleware(['auth:sanctum', \App\Http\Middleware\EnsureIsInterviewer::class])
    ->name('interviewer.')
    ->group(function () {
        Route::get('/dashboard', [\App\Http\Controllers\Api\Interviewer\DashboardController::class, 'index']);

        Route::get('/jobs', [\App\Http\Controllers\Api\Interviewer\JobController::class, 'index']);
        Route::get('/jobs/{id}', [\App\Http\Controllers\Api\Interviewer\JobController::class, 'show']);
        Route::get('/jobs/{id}/applications', [\App\Http\Controllers\Api\Interviewer\CandidateController::class, 'jobApplications']);
        Route::get('/jobs/{id}/activity-logs', [\App\Http\Controllers\Api\Interviewer\CandidateController::class, 'jobActivityLogs']);

        Route::get('/candidates', [\App\Http\Controllers\Api\Interviewer\CandidateController::class, 'index']);
        Route::get('/candidates/{id}', [\App\Http\Controllers\Api\Interviewer\CandidateController::class, 'show']);
        Route::put('/candidates/{id}/stage', [\App\Http\Controllers\Api\Interviewer\CandidateController::class, 'updateStage']);
        Route::delete('/candidates/{id}', [\App\Http\Controllers\Api\Interviewer\CandidateController::class, 'destroy']);

        // Team Collaboration
        Route::post('/candidates/{id}/notes', [\App\Http\Controllers\Api\Shared\NoteController::class, 'store']);
        Route::put('/candidates/{id}/notes/{noteId}', [\App\Http\Controllers\Api\Shared\NoteController::class, 'update']);
        Route::delete('/candidates/{id}/notes/{noteId}', [\App\Http\Controllers\Api\Shared\NoteController::class, 'destroy']);

        Route::post('/candidates/{id}/ratings', [\App\Http\Controllers\Api\Shared\RatingController::class, 'store']);
        Route::delete('/candidates/{id}/ratings/{ratingId}', [\App\Http\Controllers\Api\Shared\RatingController::class, 'destroy']);

        Route::get('/interviews/{id}', [\App\Http\Controllers\Api\Interviewer\InterviewController::class, 'show']);
        Route::put('/interviews/{id}', [\App\Http\Controllers\Api\Interviewer\InterviewController::class, 'update']);
        Route::post('/interviews/{id}/complete', [\App\Http\Controllers\Api\Interviewer\InterviewController::class, 'complete']);
        Route::post('/interviews/{id}/remind', [\App\Http\Controllers\Api\Interviewer\InterviewController::class, 'remind']);
    });

// -------------------------------------------------------------------------
// Admin Endpoints (Sanctum + EnsureAdmin)
// -------------------------------------------------------------------------
Route::prefix('admin')
    ->middleware(['auth:sanctum', \App\Http\Middleware\EnsureAdmin::class])
    ->name('admin.')
    ->group(function () {
        Route::get('/analytics/overview', [\App\Http\Controllers\Api\Admin\DashboardController::class, 'stats']);
        Route::get('/analytics/top-pages', [\App\Http\Controllers\Api\Admin\DashboardController::class, 'topPages']);
        Route::get('/analytics/recently-viewed-pages', [\App\Http\Controllers\Api\Admin\DashboardController::class, 'recentlyViewedPages']);
        Route::get('/analytics/page-views-detail', [\App\Http\Controllers\Api\Admin\DashboardController::class, 'pageViewsDetail']);
        Route::get('/analytics/top-pages-by-source', [\App\Http\Controllers\Api\Admin\DashboardController::class, 'topPagesBySource']);
        Route::get('/analytics/pages-by-source', [\App\Http\Controllers\Api\Admin\DashboardController::class, 'pagesBySource']);
        Route::get('/analytics/source-daily-traffic', [\App\Http\Controllers\Api\Admin\DashboardController::class, 'sourceDailyTraffic']);
        Route::get('/analytics/audience', [\App\Http\Controllers\Api\Admin\DashboardController::class, 'audienceMetrics']);
        Route::get('/analytics/recruitment', [\App\Http\Controllers\Api\Admin\AnalyticsController::class, 'recruitmentStats']);
        Route::get('/analytics/users', [\App\Http\Controllers\Api\Admin\AnalyticsController::class, 'userStats']);
        Route::get('/analytics/revenue', [\App\Http\Controllers\Api\Admin\AnalyticsController::class, 'revenueStats']);
        Route::get('/analytics/blog', [\App\Http\Controllers\Api\Admin\AnalyticsController::class, 'blogStats']);
        Route::get('/analytics/resume', [\App\Http\Controllers\Api\Admin\AnalyticsController::class, 'resumeStats']);
        Route::get('/analytics/geo', [\App\Http\Controllers\Api\Admin\AnalyticsController::class, 'geoStats']);
        Route::apiResource('ai-providers', \App\Http\Controllers\Api\Admin\AiProviderController::class);
        Route::get('/scraping-sources/sessions', [\App\Http\Controllers\Api\Admin\ScrapingSourceController::class, 'getSessions']);
        Route::delete('/scraping-sources/sessions/{id}', [\App\Http\Controllers\Api\Admin\ScrapingSourceController::class, 'destroySession']);
        Route::post('/scraping-sources/trigger', [\App\Http\Controllers\Api\Admin\ScrapingSourceController::class, 'trigger']);
        Route::apiResource('scraping-sources', \App\Http\Controllers\Api\Admin\ScrapingSourceController::class);
        Route::apiResource('api-sources', \App\Http\Controllers\Api\Admin\ApiSourceController::class);
        Route::apiResource('categories', \App\Http\Controllers\Api\Admin\CategoryController::class);
        Route::post('/blogs/fetch', [\App\Http\Controllers\Api\Admin\BlogController::class, 'triggerFetch']);
        Route::get('/blogs/sessions', [\App\Http\Controllers\Api\Admin\BlogController::class, 'getSessions']);
        Route::delete('/blogs/sessions/{id}', [\App\Http\Controllers\Api\Admin\BlogController::class, 'destroySession']);
        Route::post('/blogs/ai-rewrite', [\App\Http\Controllers\Api\Admin\BlogController::class, 'aiRewrite']);
        Route::apiResource('blogs', \App\Http\Controllers\Api\Admin\BlogController::class);

        Route::apiResource('interview-packs', \App\Http\Controllers\Api\Admin\InterviewPackController::class);
        Route::get('interview-packs/{packId}/questions', [\App\Http\Controllers\Api\Admin\InterviewPackQuestionController::class, 'index']);
        Route::post('interview-packs/{packId}/questions/generate-ai', [\App\Http\Controllers\Api\Admin\InterviewPackQuestionController::class, 'generateAi']);
        Route::post('interview-packs/{packId}/questions', [\App\Http\Controllers\Api\Admin\InterviewPackQuestionController::class, 'store']);
        Route::put('interview-packs/{packId}/questions/{id}', [\App\Http\Controllers\Api\Admin\InterviewPackQuestionController::class, 'update']);
        Route::delete('interview-packs/{packId}/questions/{id}', [\App\Http\Controllers\Api\Admin\InterviewPackQuestionController::class, 'destroy']);

        Route::get('/authors/pending', [\App\Http\Controllers\Api\Admin\AuthorController::class, 'pendingApprovals']);
        Route::post('/authors/{author}/approve', [\App\Http\Controllers\Api\Admin\AuthorController::class, 'approve']);
        Route::post('/authors/{author}/verify-email', [\App\Http\Controllers\Api\Admin\AuthorController::class, 'verifyEmail']);
        Route::post('/authors/{author}/suspend', [\App\Http\Controllers\Api\Admin\AuthorController::class, 'suspend']);
        Route::post('/authors/{author}/unsuspend', [\App\Http\Controllers\Api\Admin\AuthorController::class, 'unsuspend']);
        Route::apiResource('authors', \App\Http\Controllers\Api\Admin\AuthorController::class);

        // Author topics
        Route::apiResource('author-topics', \App\Http\Controllers\Api\Admin\AuthorTopicController::class);

        // Content submissions review
        Route::get('/content-submissions', [\App\Http\Controllers\Api\Admin\ContentSubmissionController::class, 'index']);
        Route::get('/content-submissions/{id}', [\App\Http\Controllers\Api\Admin\ContentSubmissionController::class, 'show']);
        Route::post('/content-submissions/{id}/approve', [\App\Http\Controllers\Api\Admin\ContentSubmissionController::class, 'approve']);
        Route::post('/content-submissions/{id}/reject', [\App\Http\Controllers\Api\Admin\ContentSubmissionController::class, 'reject']);

        // Author payment management
        Route::get('/author-payments', [\App\Http\Controllers\Api\Admin\AuthorPaymentController::class, 'index']);
        Route::post('/author-payments/{authorId}', [\App\Http\Controllers\Api\Admin\AuthorPaymentController::class, 'store']);
        Route::get('/author-payments/{authorId}/history', [\App\Http\Controllers\Api\Admin\AuthorPaymentController::class, 'show']);

        Route::get('/blog-comments', [\App\Http\Controllers\Api\Admin\BlogCommentController::class, 'index']);
        Route::post('/blog-comments/{id}/approve', [\App\Http\Controllers\Api\Admin\BlogCommentController::class, 'approve']);
        Route::delete('/blog-comments/{id}', [\App\Http\Controllers\Api\Admin\BlogCommentController::class, 'destroy']);

        Route::get('/contacts', [\App\Http\Controllers\Api\Admin\ContactMessageController::class, 'index']);
        Route::delete('/contacts/{id}', [\App\Http\Controllers\Api\Admin\ContactMessageController::class, 'destroy']);
        Route::get('/newsletter-subscribers', [\App\Http\Controllers\Api\Admin\NewsletterSubscriberController::class, 'index']);
        Route::delete('/newsletter-subscribers/{id}', [\App\Http\Controllers\Api\Admin\NewsletterSubscriberController::class, 'destroy']);

        Route::post('/pricing-plans/{id}/set-default', [\App\Http\Controllers\Api\Admin\PricingPlanController::class, 'setDefault']);
        Route::apiResource('pricing-plans', \App\Http\Controllers\Api\Admin\PricingPlanController::class);
        Route::apiResource('job-promotion-packages', \App\Http\Controllers\Api\Admin\JobPromotionPackageController::class);
        Route::apiResource('payment-gateways', \App\Http\Controllers\Api\Admin\PaymentGatewayController::class);
        Route::apiResource('advert-slots', \App\Http\Controllers\Api\Admin\AdvertSlotController::class);
        Route::post('/advert-bookings/{id}/approve', [\App\Http\Controllers\Api\Admin\AdvertBookingController::class, 'approve']);
        Route::post('/advert-bookings/{id}/reject', [\App\Http\Controllers\Api\Admin\AdvertBookingController::class, 'reject']);
        Route::post('/advert-bookings/{id}/deactivate', [\App\Http\Controllers\Api\Admin\AdvertBookingController::class, 'deactivate']);
        Route::apiResource('advert-bookings', \App\Http\Controllers\Api\Admin\AdvertBookingController::class);
        Route::post('/email-campaigns/test-send', [\App\Http\Controllers\Api\Admin\EmailCampaignController::class, 'testSend']);
        Route::post('/email-campaigns/{id}/send', [\App\Http\Controllers\Api\Admin\EmailCampaignController::class, 'sendCampaign']);
        Route::apiResource('email-campaigns', \App\Http\Controllers\Api\Admin\EmailCampaignController::class);

        // Company Hunting — specific routes before {id} wildcard
        Route::get('/company-hunting/export', [\App\Http\Controllers\Api\Admin\CompanyHuntingController::class, 'export']);
        Route::post('/company-hunting/search', [\App\Http\Controllers\Api\Admin\CompanyHuntingController::class, 'search']);
        Route::delete('/company-hunting/bulk-delete', [\App\Http\Controllers\Api\Admin\CompanyHuntingController::class, 'bulkDelete']);
        Route::post('/company-hunting/send-email', [\App\Http\Controllers\Api\Admin\CompanyHuntingController::class, 'sendEmail']);
        Route::post('/company-hunting/test-send-email', [\App\Http\Controllers\Api\Admin\CompanyHuntingController::class, 'testSendEmail']);
        Route::get('/company-hunting', [\App\Http\Controllers\Api\Admin\CompanyHuntingController::class, 'index']);
        Route::delete('/company-hunting/{id}', [\App\Http\Controllers\Api\Admin\CompanyHuntingController::class, 'destroy']);

        Route::apiResource('jobs', \App\Http\Controllers\Api\Admin\JobController::class);
        Route::apiResource('countries', \App\Http\Controllers\Api\Admin\CountryController::class);
        Route::apiResource('states', \App\Http\Controllers\Api\Admin\StateController::class);
        Route::apiResource('cities', \App\Http\Controllers\Api\Admin\CityController::class);
        Route::get('/companies/search', [\App\Http\Controllers\Api\Admin\CompanyController::class, 'search']);
        Route::apiResource('companies', \App\Http\Controllers\Api\Admin\CompanyController::class);
        Route::apiResource('company-reviews', \App\Http\Controllers\Api\Admin\CompanyReviewController::class)->only(['index', 'destroy']);

        // ATS Admin Pipelines
        Route::apiResource('pipelines', \App\Http\Controllers\Api\Admin\PipelineController::class);
        Route::post('/pipelines/{pipeline}/stages', [\App\Http\Controllers\Api\Admin\PipelineController::class, 'storeStage']);
        Route::put('/pipelines/{pipeline}/stages/{stage}', [\App\Http\Controllers\Api\Admin\PipelineController::class, 'updateStage']);
        Route::delete('/pipelines/{pipeline}/stages/{stage}', [\App\Http\Controllers\Api\Admin\PipelineController::class, 'destroyStage']);
        Route::post('/pipelines/{pipeline}/stages-reorder', [\App\Http\Controllers\Api\Admin\PipelineController::class, 'reorderStages']);

        // ATS Phase 3 - Question Bank & Prep Hub
        Route::apiResource('question-groups', \App\Http\Controllers\Api\Admin\QuestionGroupController::class);
        Route::get('/assessment-questions/stats', [\App\Http\Controllers\Api\Admin\AssessmentQuestionController::class, 'stats']);
        Route::post('/assessment-questions/ai-generate', [\App\Http\Controllers\Api\Admin\AssessmentQuestionController::class, 'aiGenerate']);
        Route::post('/assessment-questions/import', [\App\Http\Controllers\Api\Admin\AssessmentQuestionController::class, 'importCsv']);
        Route::apiResource('assessment-questions', \App\Http\Controllers\Api\Admin\AssessmentQuestionController::class);
        Route::get('prep-assessments/{id}/attempts', [\App\Http\Controllers\Api\Admin\AssessmentController::class, 'attempts']);
        Route::apiResource('prep-assessments', \App\Http\Controllers\Api\Admin\AssessmentController::class);

        // Assessment Error Reporting
        Route::get('/assessment-errors', [\App\Http\Controllers\Api\Admin\AssessmentErrorReportController::class, 'index']);
        Route::put('/assessment-errors/{id}', [\App\Http\Controllers\Api\Admin\AssessmentErrorReportController::class, 'update']);

        // Travel & Affiliate (Phase 7)
        Route::apiResource('destinations', \App\Http\Controllers\Api\Admin\DestinationController::class);
        Route::apiResource('testimonials', \App\Http\Controllers\Api\Admin\TestimonialController::class);
        Route::apiResource('affiliates', \App\Http\Controllers\Api\Admin\AffiliateController::class);
        Route::apiResource('resume-templates', \App\Http\Controllers\Api\Admin\ResumeTemplateController::class);

        Route::post('/admins/{admin}/toggle-verification', [\App\Http\Controllers\Api\Admin\AdminController::class, 'toggleVerification']);
        Route::post('/admins/{admin}/toggle-suspension', [\App\Http\Controllers\Api\Admin\AdminController::class, 'toggleSuspension']);
        Route::apiResource('admins', \App\Http\Controllers\Api\Admin\AdminController::class);

        Route::post('/candidates/{candidate}/toggle-verification', [\App\Http\Controllers\Api\Admin\CandidateController::class, 'toggleVerification']);
        Route::post('/candidates/{candidate}/toggle-suspension', [\App\Http\Controllers\Api\Admin\CandidateController::class, 'toggleSuspension']);
        Route::apiResource('candidates', \App\Http\Controllers\Api\Admin\CandidateController::class);

        Route::post('/interviewers/{interviewer}/toggle-verification', [\App\Http\Controllers\Api\Admin\InterviewerController::class, 'toggleVerification']);
        Route::post('/interviewers/{interviewer}/toggle-suspension', [\App\Http\Controllers\Api\Admin\InterviewerController::class, 'toggleSuspension']);
        Route::apiResource('interviewers', \App\Http\Controllers\Api\Admin\InterviewerController::class)->except(['store', 'show']);

        Route::get('/employers/search', [\App\Http\Controllers\Api\Admin\EmployerController::class, 'search']);
        Route::post('/employers/{employer}/toggle-verification', [\App\Http\Controllers\Api\Admin\EmployerController::class, 'toggleVerification']);
        Route::post('/employers/{employer}/toggle-suspension', [\App\Http\Controllers\Api\Admin\EmployerController::class, 'toggleSuspension']);
        Route::apiResource('employers', \App\Http\Controllers\Api\Admin\EmployerController::class);
        Route::apiResource('advert-requests', \App\Http\Controllers\Api\Admin\AdvertRequestController::class);

        Route::post('/ad-codes/{ad_code}/toggle', [\App\Http\Controllers\Api\Admin\AdCodeController::class, 'toggle']);
        Route::apiResource('ad-codes', \App\Http\Controllers\Api\Admin\AdCodeController::class);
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
        Route::post('/social/ai-rewrite', [\App\Http\Controllers\Api\Admin\SocialMediaController::class, 'aiRewrite']);
        Route::delete('/social/schedule/{id}', [\App\Http\Controllers\Api\Admin\SocialMediaController::class, 'deleteSchedule']);
    });

// External API Endpoints (Employer)
Route::prefix('v1')
    ->middleware([
        \App\Http\Middleware\ExternalApiMiddleware::class
    ])
    ->name('external.')
    ->group(function () {
        Route::get('/blogs', [\App\Http\Controllers\Api\Employer\ExternalApiController::class, 'blogs']);
        Route::get('/jobs', [\App\Http\Controllers\Api\Employer\ExternalApiController::class, 'jobs']);
        Route::get('/categories', [\App\Http\Controllers\Api\Employer\ExternalApiController::class, 'categories']);
    });

// Page Views Analytics routes
Route::post('/analytics/pageview', [PageViewAnalytics::class, 'track']);
Route::post('/analytics/broadcasting/auth', [PageViewAnalytics::class, 'broadcastingAuth']);
Route::get('/admin/analytics/stats', [PageViewAnalytics::class, 'stats']);

// Admin: real-time online user count via Reverb presence channel
Route::get('/admin/analytics/online-users', function () {
    try {
        $pusher = new \Pusher\Pusher(
            config('broadcasting.connections.reverb.key'),
            config('broadcasting.connections.reverb.secret'),
            config('broadcasting.connections.reverb.app_id'),
            [
                'host'   => config('broadcasting.connections.reverb.options.host'),
                'port'   => config('broadcasting.connections.reverb.options.port'),
                'scheme' => config('broadcasting.connections.reverb.options.scheme'),
            ]
        );

        // get_channel_info returns a stdClass object
        $channelInfo = $pusher->get_channel_info('presence-online', ['info' => 'user_count,subscription_count']);

        $occupied = isset($channelInfo->occupied) ? (bool) $channelInfo->occupied : false;
        $total    = isset($channelInfo->user_count) ? (int) $channelInfo->user_count : 0;

        return response()->json([
            'total' => $occupied ? $total : 0,
            'real'  => $occupied ? $total : 0,
            'bot'   => 0,
        ]);
    } catch (\Exception $e) {
        \Illuminate\Support\Facades\Log::error('Failed to fetch online users from Reverb: ' . $e->getMessage());
        return response()->json(['total' => 0, 'real' => 0, 'bot' => 0]);
    }
})->middleware('auth:sanctum');


