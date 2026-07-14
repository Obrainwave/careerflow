# Content Author System – Phased Implementation Plan

## Overview

Build a full Content Author system on top of the existing **CareerFlow** monorepo (`careerbk` = Laravel API, `careerft` = Next.js frontend). The system allows external authors to register, complete a profile, get admin-approved, select topics, submit blog content for review, earn money from approved posts and qualified views, and receive manual payments managed by the admin.

---

## Coding Standards & Conventions

### Controller Actions — try...catch
Every controller action must be wrapped in `try...catch` exactly like existing controllers (e.g., `RegisterController`, `BlogController`):
```php
try {
    // logic
    return response()->json([...]);
} catch (ValidationException $e) {
    return response()->json(['error' => 'Validation failed', 'errors' => $e->errors()], 422);
} catch (\Exception $e) {
    Log::error('...', ['trace' => $e->getTraceAsString()]);
    return response()->json(['error' => '...'], 500);
}
```

### Email Layout
All new Mailables must:
- Extend [`resources/views/layouts/email.blade.php`](file:///home/brainwave/projects/careerflow/careerbk/resources/views/layouts/email.blade.php) via `@extends('layouts.email')` / `@section('content')`
- Have a dedicated Blade view in `resources/views/emails/author/`
- Follow the structure in [`NewApplicationMail.php`](file:///home/brainwave/projects/careerflow/careerbk/app/Mail/NewApplicationMail.php): `Queueable`, `SerializesModels`, `envelope()`, `content()`

### Docker
Backend runs in Docker. All `artisan` commands must run inside the container:
```bash
docker compose exec app php artisan migrate
docker compose exec app php artisan db:seed --class=AuthorSettingsSeeder
```

---

## Confirmed Decisions

| # | Decision | Resolution |
|---|----------|------------|
| 1 | Author account type | `users.account = 4` |
| 2 | Payment channels | Both **bank** (name, account number, SWIFT) **and PayPal** available to all authors |
| 3 | Plagiarism check | Manual admin review. `accepted_plagiarism_percentage` is a reviewer guideline only. Cosine similarity is used only for content deduplication display |
| 4 | Amounts | USD throughout |
| 5 | Author portal | Dedicated `/author/...` route group in Next.js |
| 6 | Wallet | Generic `wallets` + `wallet_transactions` tables (polymorphic, scalable) |

---

## Phase 1 — Database Migrations

> **Goal**: Lay the complete database foundation. All subsequent phases depend on this.

Run after completion:
```bash
docker compose exec app php artisan migrate
```

---

### 1.1 Extend `authors` table

**File**: `[NEW] database/migrations/YYYY_MM_DD_000001_add_account_fields_to_authors_table.php`

Add to existing `authors` table:
- `user_id` — `unsignedBigInteger`, nullable, unique, FK → `users.id`, nullOnDelete
- `is_approved` — `boolean`, default `false`
- `approved_at` — `timestamp`, nullable

> [!NOTE]
> Payment info and balances live in separate tables. Do not add them to `authors`.

---

### 1.2 Author Payment Info

**File**: `[NEW] database/migrations/YYYY_MM_DD_000002_create_author_payment_info_table.php`

Create `author_payment_info`:
- `id`
- `author_id` — FK → `authors.id`, unique, cascade delete
- `bank_name` — string, nullable
- `bank_account_number` — string, nullable
- `bank_account_name` — string, nullable
- `swift_code` — string, nullable
- `paypal_email` — string, nullable
- `is_complete` — boolean, default `false`
- `timestamps`

---

### 1.3 Wallets (Generic/Polymorphic)

**File**: `[NEW] database/migrations/YYYY_MM_DD_000003_create_wallets_table.php`

Create `wallets`:
- `id`
- `owner_type` — string (e.g. `'App\Models\Author'`)
- `owner_id` — unsignedBigInteger
- Unique index on `[owner_type, owner_id]`
- `balance` — decimal(10,2), default `0.00`
- `total_earned` — decimal(10,2), default `0.00`
- `total_paid` — decimal(10,2), default `0.00`
- `timestamps`

---

### 1.4 Wallet Transactions

**File**: `[NEW] database/migrations/YYYY_MM_DD_000004_create_wallet_transactions_table.php`

Create `wallet_transactions`:
- `id`
- `wallet_id` — FK → `wallets.id`, cascade delete
- `type` — enum(`credit`, `debit`)
- `source` — enum(`content_approval`, `view_earnings`, `manual_payment`)
- `amount` — decimal(10,2) — always positive
- `balance_before` — decimal(10,2) — balance snapshot before this transaction
- `balance_after` — decimal(10,2) — balance snapshot after this transaction
- `reference_id` — unsignedBigInteger, nullable — links to triggering record
- `description` — string
- `timestamps`
- Index on `[wallet_id, created_at]`

---

### 1.5 Author Topics

**File**: `[NEW] database/migrations/YYYY_MM_DD_000005_create_author_topics_table.php`

Create `author_topics`:
- `id`
- `category_id` — FK → `categories.id`
- `topic` — string
- `description` — text
- `amount` — decimal(8,2) — earned on approval
- `author_limit` — integer — max authors allowed on this topic
- `min_words` — integer
- `accepted_plagiarism_percentage` — decimal(5,2) — reviewer guideline
- `views_amount_per_100` — decimal(8,2) — USD earned per 100 qualified views
- `is_active` — boolean, default `true`
- `timestamps`

---

### 1.6 Author Topic Selections

**File**: `[NEW] database/migrations/YYYY_MM_DD_000006_create_author_topic_selections_table.php`

Create `author_topic_selections`:
- `id`
- `author_id` — FK → `authors.id`, cascade delete
- `topic_id` — FK → `author_topics.id`, cascade delete
- `status` — enum(`active`, `completed`), default `active`
- `selected_at` — timestamp (set to `now()` on insert)
- Unique constraint on `[author_id, topic_id]`
- `timestamps`

---

### 1.7 Content Submissions

**File**: `[NEW] database/migrations/YYYY_MM_DD_000007_create_content_submissions_table.php`

Create `content_submissions`:
- `id`
- `author_id` — FK → `authors.id`, cascade delete
- `topic_id` — FK → `author_topics.id`
- `category_id` — FK → `categories.id`
- `title` — string
- `slug` — string, unique
- `content` — longText
- `excerpt` — text, nullable
- `image` — string — WEBP path, validated in controller
- `word_count` — integer, default `0`
- `status` — enum(`pending`, `approved`, `rejected`), default `pending`
- `rejection_note` — text, nullable
- `can_resubmit` — boolean, default `true`
- `blog_post_id` — unsignedBigInteger, nullable, FK → `blog_posts.id`, nullOnDelete
- `similarity_results` — json, nullable
- `approved_at` — timestamp, nullable
- `rejected_at` — timestamp, nullable
- `timestamps`

---

### 1.8 Author Qualified Views

**File**: `[NEW] database/migrations/YYYY_MM_DD_000008_create_author_qualified_views_table.php`

Create `author_qualified_views` (completely separate from existing `blog_visits`):
- `id`
- `blog_post_id` — FK → `blog_posts.id`, cascade delete
- `author_id` — FK → `authors.id`, cascade delete
- `visitor_fingerprint` — string — hashed (IP + UA + timezone), not raw PII
- `visitor_ip` — string, nullable
- `is_qualified` — boolean, default `false`
- `qualified_at` — timestamp, nullable
- `read_seconds` — integer, default `0`
- `scroll_depth` — decimal(5,2), default `0`
- `earnings_processed_at` — timestamp, nullable — stamped by scheduler when processed
- `is_flagged` — boolean, default `false`
- `flag_reason` — string, nullable
- `timestamps`
- Index on `[visitor_fingerprint, blog_post_id]`
- Index on `[created_at]`

---

### 1.9 Author Payments

**File**: `[NEW] database/migrations/YYYY_MM_DD_000009_create_author_payments_table.php`

Create `author_payments`:
- `id`
- `author_id` — FK → `authors.id`
- `wallet_id` — FK → `wallets.id`
- `amount` — decimal(10,2) — USD
- `payment_channel` — enum(`bank`, `paypal`)
- `reference` — string, nullable — bank ref or PayPal transaction ID
- `note` — text, nullable
- `status` — enum(`pending`, `paid`), default `pending`
- `paid_at` — timestamp, nullable
- `timestamps`

---

### 1.10 Settings Seeder

**File**: `[NEW] database/seeders/AuthorSettingsSeeder.php`

Insert into `settings` table (using `Setting::updateOrCreate`):

| key | group | type | default | label |
|-----|-------|------|---------|-------|
| `author_payout_threshold` | `author` | `number` | `100` | Payout Threshold (USD) |
| `author_registration_enabled` | `author` | `boolean` | `true` | Enable Author Registration |

Also extend `SettingController::seed()` to include these two keys so the admin can re-seed from the UI.

**File**: `[MODIFY] app/Http/Controllers/Api/Admin/SettingController.php`

---

## Phase 2 — Core Models

> **Goal**: Create all Eloquent models with relationships, casts, and business-logic helpers. No HTTP layer yet.

---

### 2.1 Modify Existing Models

**File**: `[MODIFY] app/Models/User.php`
- Add `isAuthor()` → `return (int)$this->account === 4`
- Add case `4 => 'author'` to `roleName()` match
- Add `author()` → `hasOne(Author::class)`

**File**: `[MODIFY] app/Models/Author.php`
- Add to `$fillable`: `user_id`, `is_approved`, `approved_at`
- Add to `$casts`: `is_approved` → `boolean`, `approved_at` → `datetime`
- Add relationships:
  - `user()` → `belongsTo(User::class)`
  - `wallet()` → `morphOne(Wallet::class, 'owner')`
  - `paymentInfo()` → `hasOne(AuthorPaymentInfo::class)`
  - `payments()` → `hasMany(AuthorPayment::class)`
  - `topics()` → `belongsToMany(AuthorTopic::class, 'author_topic_selections')`
  - `topicSelections()` → `hasMany(AuthorTopicSelection::class)`
  - `submissions()` → `hasMany(ContentSubmission::class)`
  - `qualifiedViews()` → `hasMany(AuthorQualifiedView::class)`
- Add helper `isProfileComplete(): bool` — returns `true` only when `avatar`, `name`, `title`, `specialty`, `about` are all non-empty strings AND `social_media` is an array with at least 2 entries

---

### 2.2 New Models

**File**: `[NEW] app/Models/Wallet.php`
- `$fillable`: `owner_type`, `owner_id`, `balance`, `total_earned`, `total_paid`
- `$casts`: `balance`, `total_earned`, `total_paid` → `decimal:2`
- Relationships:
  - `owner()` → `morphTo()`
  - `transactions()` → `hasMany(WalletTransaction::class)`
- Method `credit(float $amount, string $source, string $description, ?int $referenceId = null): WalletTransaction`
  - Wraps in `DB::transaction()`
  - Snapshots `balance_before = $this->balance`
  - Increments `balance` and `total_earned` atomically using `increment()`
  - Creates and returns a `WalletTransaction` with `type=credit`
- Method `debit(float $amount, string $source, string $description, ?int $referenceId = null): WalletTransaction`
  - Wraps in `DB::transaction()`
  - Snapshots `balance_before = $this->balance`
  - Decrements `balance` and increments `total_paid` atomically
  - Creates and returns a `WalletTransaction` with `type=debit`

**File**: `[NEW] app/Models/WalletTransaction.php`
- `$fillable`: all columns
- `$casts`: `type` → string, `source` → string, `amount`/`balance_before`/`balance_after` → `decimal:2`
- Relationship: `wallet()` → `belongsTo(Wallet::class)`

**File**: `[NEW] app/Models/AuthorPaymentInfo.php`
- `$fillable`: all columns
- `$casts`: `is_complete` → boolean
- Relationship: `author()` → `belongsTo(Author::class)`
- Method `markComplete(): void` — sets `is_complete = true` when at least one full channel is provided (all three bank fields filled OR `paypal_email` filled), then saves

**File**: `[NEW] app/Models/AuthorTopic.php`
- `$fillable`: all columns from `author_topics`
- `$casts`: `is_active` → boolean, `amount`/`views_amount_per_100`/`accepted_plagiarism_percentage` → decimal
- Relationships:
  - `category()` → `belongsTo(Category::class)`
  - `selections()` → `hasMany(AuthorTopicSelection::class, 'topic_id')`
  - `submissions()` → `hasMany(ContentSubmission::class, 'topic_id')`
- Scope `scopeActive($query)` — `where('is_active', true)`
- Method `availableSlots(): int` — returns `$this->author_limit - $this->selections()->count()`
- Method `hasAvailableSlot(): bool` — returns `$this->availableSlots() > 0`

**File**: `[NEW] app/Models/AuthorTopicSelection.php`
- `$fillable`: `author_id`, `topic_id`, `status`, `selected_at`
- `$casts`: `selected_at` → datetime
- Relationships:
  - `author()` → `belongsTo(Author::class)`
  - `topic()` → `belongsTo(AuthorTopic::class)`

**File**: `[NEW] app/Models/ContentSubmission.php`
- `$fillable`: all columns
- `$casts`: `similarity_results` → array, `can_resubmit` → boolean, `approved_at`/`rejected_at` → datetime
- Auto-generates `slug` from `title` on `creating` event (same Str::slug pattern as `BlogPost`)
- Relationships:
  - `author()` → `belongsTo(Author::class)`
  - `topic()` → `belongsTo(AuthorTopic::class)`
  - `category()` → `belongsTo(Category::class)`
  - `blogPost()` → `belongsTo(BlogPost::class)`

**File**: `[NEW] app/Models/AuthorQualifiedView.php`
- `$fillable`: all columns
- `$casts`: `is_qualified` → boolean, `is_flagged` → boolean, `qualified_at`/`earnings_processed_at` → datetime
- Relationships:
  - `blogPost()` → `belongsTo(BlogPost::class)`
  - `author()` → `belongsTo(Author::class)`

**File**: `[NEW] app/Models/AuthorPayment.php`
- `$fillable`: all columns
- `$casts`: `status` → string, `paid_at` → datetime, `amount` → `decimal:2`
- Relationships:
  - `author()` → `belongsTo(Author::class)`
  - `wallet()` → `belongsTo(Wallet::class)`

---

## Phase 3 — Auth, Middleware & Routes (Backend Foundation)

> **Goal**: Enable author registration, login, and route-level access control. Delivers the bare registration API and middleware gate that all later phases depend on.

---

### 3.1 Author Registration Controller

**File**: `[NEW] app/Http/Controllers/Api/Auth/AuthorRegisterController.php`
Namespace: `App\Http\Controllers\Api\Auth`

Endpoint: `POST /api/author/register`

Logic (entire `__invoke` wrapped in `try...catch`):
1. Validate: `name` (required, string), `email` (required, email, unique:users), `password` (required, min:8, confirmed, uppercase + lowercase + digit regex), `phone` (nullable, string), `country_id` (required, exists:countries,id), `writing_skill` (required, string, min:300)
2. Resolve visitor IP country using `GeoLocationService` to pre-select `country_id` default on the frontend (same pattern as existing `RegisterController`)
3. `DB::beginTransaction()`
4. Generate 6-digit verification code, set `verification_expires_at = now()->addHour()`
5. Create `User` with `account = 4`, `name`, `email`, `password` (hashed), `phone`, `verification_code`, `verification_expires_at`
6. Create `Author` with `user_id = $user->id`, `name = $data['name']` (other profile fields left null — completed on first login)
7. Create `Wallet` with `owner_type = Author::class`, `owner_id = $author->id`
8. Create `AuthorPaymentInfo` with `author_id = $author->id` (all fields null, `is_complete = false`)
9. `DB::commit()`
10. Dispatch `SendVerificationEmailJob::dispatch($user, $verificationCode)` (existing job, no changes)
11. Return `201` with `{ message, email, requires_verification: true }`

---

### 3.2 Middleware

**File**: `[NEW] app/Http/Middleware/EnsureIsAuthor.php`
- Checks `auth()->user()?->isAuthor()` — returns `403 { error: 'Unauthorized' }` if not

**File**: `[NEW] app/Http/Middleware/EnsureAuthorProfileComplete.php`
- Loads `auth()->user()->author`
- If `!$author->isProfileComplete()` → returns `403 { error: 'Profile incomplete', profile_incomplete: true }`

**File**: `[NEW] app/Http/Middleware/EnsureAuthorApproved.php`
- Loads `auth()->user()->author`
- If `!$author->is_approved` → returns `403 { error: 'Account not approved', not_approved: true }`

Register all three in `bootstrap/app.php` (or `app/Http/Kernel.php` depending on project Laravel version).

---

### 3.3 Routes

**File**: `[MODIFY] routes/api.php`

Add alongside existing auth routes (before authenticated groups):
```php
// Author Registration (public)
Route::post('/author/register', \App\Http\Controllers\Api\Auth\AuthorRegisterController::class)
    ->middleware('throttle:3,1')
    ->name('author.register');
```

Add author-authenticated group:
```php
Route::prefix('author')
    ->middleware(['auth:sanctum', \App\Http\Middleware\EnsureIsAuthor::class])
    ->name('author.')
    ->group(function () {

        // Profile — accessible without profile completion or approval
        Route::get('/profile', [\App\Http\Controllers\Api\Author\ProfileController::class, 'show']);
        Route::post('/profile', [\App\Http\Controllers\Api\Author\ProfileController::class, 'update']);

        // Payment info — accessible without profile completion
        Route::get('/payment-info', [\App\Http\Controllers\Api\Author\PaymentInfoController::class, 'show']);
        Route::post('/payment-info', [\App\Http\Controllers\Api\Author\PaymentInfoController::class, 'update']);

        // Dashboard — requires profile complete
        Route::middleware(\App\Http\Middleware\EnsureAuthorProfileComplete::class)->group(function () {
            Route::get('/dashboard', [\App\Http\Controllers\Api\Author\DashboardController::class, 'index']);
            Route::get('/wallet', [\App\Http\Controllers\Api\Author\WalletController::class, 'summary']);
            Route::get('/wallet/transactions', [\App\Http\Controllers\Api\Author\WalletController::class, 'transactions']);
            Route::get('/payments', [\App\Http\Controllers\Api\Author\WalletController::class, 'paymentHistory']);
            Route::get('/analytics', [\App\Http\Controllers\Api\Author\AnalyticsController::class, 'index']);
            Route::get('/submissions', [\App\Http\Controllers\Api\Author\SubmissionController::class, 'index']);
            Route::get('/submissions/{id}', [\App\Http\Controllers\Api\Author\SubmissionController::class, 'show']);

            // Approved authors only
            Route::middleware(\App\Http\Middleware\EnsureAuthorApproved::class)->group(function () {
                Route::get('/topics', [\App\Http\Controllers\Api\Author\TopicController::class, 'index']);
                Route::post('/topics/{id}/select', [\App\Http\Controllers\Api\Author\TopicController::class, 'select']);
                Route::post('/submissions', [\App\Http\Controllers\Api\Author\SubmissionController::class, 'store']);
            });
        });
    });

// Qualified view tracking — public, no auth
Route::post('/author/posts/{blogPostId}/view-event', \App\Http\Controllers\Api\Author\QualifiedViewController::class)
    ->middleware('throttle:30,1');
```

Add admin routes (inside existing `admin` prefix group):
```php
// Author management extensions
Route::get('/authors/pending', [\App\Http\Controllers\Api\Admin\AuthorController::class, 'pendingApprovals']);
Route::post('/authors/{id}/approve', [\App\Http\Controllers\Api\Admin\AuthorController::class, 'approve']);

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
```

---

## Phase 4 — Email Notifications

> **Goal**: Create all Mailable classes and Blade views before building controllers, so controllers can immediately dispatch emails when implemented.

All Blade views extend `@extends('layouts.email')` and use `@section('title')` / `@section('content')`.

---

| # | Mailable | Blade View | Trigger | Recipient |
|---|----------|-----------|---------|-----------|
| 4.1 | `app/Mail/AuthorApprovalMail.php` | `resources/views/emails/author/author-approval.blade.php` | Admin approves author | Author |
| 4.2 | `app/Mail/ContentApprovedMail.php` | `resources/views/emails/author/content-approved.blade.php` | Admin approves submission | Author |
| 4.3 | `app/Mail/ContentRejectedMail.php` | `resources/views/emails/author/content-rejected.blade.php` | Admin rejects submission — includes rejection note and resubmit indicator | Author |
| 4.4 | `app/Mail/NewContentSubmissionAdmin.php` | `resources/views/emails/author/new-submission-admin.blade.php` | Author submits content | Admin (`Setting::get('admin_email')`) |
| 4.5 | `app/Mail/SuspiciousViewActivityAlert.php` | `resources/views/emails/author/suspicious-view-alert.blade.php` | View manipulation detected | Admin (`Setting::get('admin_email')`) |

Each Mailable:
- Accepts required data as constructor properties
- Uses `envelope()` for the subject line
- Uses `content()` returning the view path with `with` data
- Implements `ShouldQueue` (dispatched asynchronously)

---

## Phase 5 — Author-Facing API Controllers

> **Goal**: Build all API controllers that the author portal will consume. Phase 3 routes already exist — this fills in the controller implementations.

---

### 5.1 Profile Controller

**File**: `[NEW] app/Http/Controllers/Api/Author/ProfileController.php`

`show()` — `GET /api/author/profile`:
- Returns author record with `user`, `paymentInfo`, `wallet` summary, `is_approved`, `isProfileComplete()` result

`update()` — `POST /api/author/profile`:
- Validates: `name` (required), `title` (required), `specialty` (required), `about` (required), `social_media` (required, array, min:2), `avatar` (nullable, image, mimes:webp,jpg,jpeg,png, max:2048)
- Stores avatar to `public/avatars`
- Updates author record
- Returns updated author

---

### 5.2 Payment Info Controller

**File**: `[NEW] app/Http/Controllers/Api/Author/PaymentInfoController.php`

`show()` — `GET /api/author/payment-info`:
- Returns `AuthorPaymentInfo` for the authenticated author
- Includes `is_complete`, `banner_visible` (true if `!is_complete`)

`update()` — `POST /api/author/payment-info`:
- Validates: `bank_name` / `bank_account_number` / `bank_account_name` / `swift_code` / `paypal_email` (all nullable, strings)
- Updates `AuthorPaymentInfo`
- Calls `$paymentInfo->markComplete()` to set `is_complete` if thresholds met
- Returns updated record

---

### 5.3 Dashboard Controller

**File**: `[NEW] app/Http/Controllers/Api/Author/DashboardController.php`

`index()` — `GET /api/author/dashboard`:
Returns:
```json
{
  "is_approved": false,
  "profile_complete": true,
  "payment_info_complete": false,
  "wallet": { "balance": 0, "total_earned": 0, "total_paid": 0 },
  "submission_stats": { "pending": 0, "approved": 0, "rejected": 0 },
  "total_qualified_views": 0,
  "recent_submissions": [...]
}
```

---

### 5.4 Topic Controller

**File**: `[NEW] app/Http/Controllers/Api/Author/TopicController.php`

`index()` — `GET /api/author/topics`:
- Returns `AuthorTopic::active()->with('category')->get()`
- Each topic includes `available_slots` (computed from `availableSlots()`)

`select()` — `POST /api/author/topics/{id}/select`:
- Validates topic exists and is active
- Calls `$topic->hasAvailableSlot()` — returns `422` if no slots remain
- Checks author hasn't already selected this topic (unique constraint guard)
- Creates `AuthorTopicSelection`
- Returns success

---

### 5.5 Submission Controller

**File**: `[NEW] app/Http/Controllers/Api/Author/SubmissionController.php`

`index()` — `GET /api/author/submissions`:
- Returns paginated `ContentSubmission` for authenticated author with `topic`, `category`, `blogPost`

`show()` — `GET /api/author/submissions/{id}`:
- Returns single submission including `rejection_note`, `can_resubmit`, `similarity_results`

`store()` — `POST /api/author/submissions`:
- Validates:
  - `topic_id` (required, must be in author's active selections)
  - `category_id` (required, exists:categories)
  - `title` (required, string)
  - `content` (required, string, min words enforced from topic's `min_words`)
  - `image` (required, file, mimes:webp, max:500, aspect ratio 6:9 validated via `getimagesize`)
  - `excerpt` (nullable, string)
- Stores image to `public/submission-images`
- Counts and stores `word_count`
- Runs cosine similarity against active `blog_posts` (reuse same pgvector query pattern from existing `BlogController`)
- Stores submission in `content_submissions` with `status = pending`, `similarity_results`
- Dispatches `NewContentSubmissionAdmin` email to `Setting::get('admin_email')`
- Returns submission record + similarity results (so frontend can show the modal)

---

### 5.6 Wallet Controller

**File**: `[NEW] app/Http/Controllers/Api/Author/WalletController.php`

`summary()` — `GET /api/author/wallet`:
- Returns `$author->wallet` with `balance`, `total_earned`, `total_paid`
- Includes `payout_threshold` from `Setting::get('author_payout_threshold')`

`transactions()` — `GET /api/author/wallet/transactions`:
- Paginated `WalletTransaction` for the author's wallet, ordered by `created_at desc`

`paymentHistory()` — `GET /api/author/payments`:
- Paginated `AuthorPayment` for the author, ordered by `created_at desc`

---

### 5.7 Analytics Controller

**File**: `[NEW] app/Http/Controllers/Api/Author/AnalyticsController.php`

`index()` — `GET /api/author/analytics`:
- Returns per-post stats: blog post title, total qualified views, earnings from views
- Queries `author_qualified_views` grouped by `blog_post_id` for the authenticated author
- Joins with `content_submissions` to get linked blog post details

---

## Phase 6 — Admin Backend Extensions

> **Goal**: Extend the admin API to support author approval, topic management, submission review, and payment recording.

---

### 6.1 Extend Author Controller

**File**: `[MODIFY] app/Http/Controllers/Api/Admin/AuthorController.php`

Add `pendingApprovals()` — `GET /api/admin/authors/pending`:
- Returns authors where `user_id IS NOT NULL` and `is_approved = false`, with `user` relationship

Add `approve(Author $author)` — `POST /api/admin/authors/{id}/approve`:
- Sets `is_approved = true`, `approved_at = now()`
- Saves author
- Dispatches `AuthorApprovalMail` to `$author->user->email`
- Returns success

Extend `index()`:
- Add `with(['user', 'wallet', 'paymentInfo'])` to the query
- Include `is_approved` in response

---

### 6.2 Author Topic Controller

**File**: `[NEW] app/Http/Controllers/Api/Admin/AuthorTopicController.php`

Full CRUD:

`index()` — paginated list with `category`, selections count, submissions count

`store()` — validates all fields:
- `category_id` (required, exists:categories)
- `topic` (required, string, max:255)
- `description` (required, string)
- `amount` (required, numeric, min:0)
- `author_limit` (required, integer, min:1)
- `min_words` (required, integer, min:100)
- `accepted_plagiarism_percentage` (required, numeric, min:0, max:100)
- `views_amount_per_100` (required, numeric, min:0)

`show()`, `update()`, `destroy()` — standard pattern matching existing controllers

---

### 6.3 Content Submission Controller

**File**: `[NEW] app/Http/Controllers/Api/Admin/ContentSubmissionController.php`

`index()` — `GET /api/admin/content-submissions`:
- Paginated, with filters: `status`, `author_id`, `topic_id`
- Eager loads: `author.user`, `topic`, `category`
- Includes `word_count`, `similarity_results`, `rejection_note`

`show($id)` — `GET /api/admin/content-submissions/{id}`:
- Full submission with content, author details, topic details (including `accepted_plagiarism_percentage` as reviewer guideline), similarity results

`approve($id)` — `POST /api/admin/content-submissions/{id}/approve`:
1. Load submission with `author.wallet`, `topic`
2. Validate `status === 'pending'`
3. `DB::transaction()`:
   - Create `BlogPost` from submission fields (title, slug, content, excerpt, image, category_id, author_id, reading_time auto-calculated, status = published)
   - Update submission: `status = approved`, `blog_post_id`, `approved_at = now()`
   - Update topic selection status to `completed`
   - Call `$author->wallet->credit($topic->amount, 'content_approval', "Content approval: {$submission->title}", $submission->id)`
4. Dispatch `ContentApprovedMail` to author
5. Return success

`reject($id)` — `POST /api/admin/content-submissions/{id}/reject`:
- Validates: `rejection_note` (required, string), `can_resubmit` (required, boolean)
- Updates submission: `status = rejected`, `rejection_note`, `can_resubmit`, `rejected_at = now()`
- Dispatches `ContentRejectedMail` to author (includes note and resubmit flag)
- Returns success

---

### 6.4 Author Payment Controller

**File**: `[NEW] app/Http/Controllers/Api/Admin/AuthorPaymentController.php`

`index()` — `GET /api/admin/author-payments`:
- Returns all authors (with `wallet`, `paymentInfo`, `user`) who have `user_id IS NOT NULL`
- Includes `threshold_reached` boolean (wallet balance ≥ `Setting::get('author_payout_threshold')`)

`store($authorId)` — `POST /api/admin/author-payments/{authorId}`:
- Validates: `amount` (required, numeric, min:0.01), `payment_channel` (required, in:bank,paypal), `reference` (nullable, string), `note` (nullable, string)
- `DB::transaction()`:
  - Create `AuthorPayment` record
  - Call `$author->wallet->debit($amount, 'manual_payment', "Manual payout via {$channel}", $payment->id)`
  - Update `AuthorPayment.wallet_id`
- Returns payment record

`show($authorId)` — `GET /api/admin/author-payments/{authorId}/history`:
- Returns author with full `wallet.transactions` (paginated) and `payments` history

---

## Phase 7 — Qualified View Tracking & Security

> **Goal**: Implement the defensively-designed qualified view system and manipulation detection. Entirely separate from existing `blog_visits`.

---

### 7.1 Security Service

**File**: `[NEW] app/Services/AuthorViewSecurityService.php`

Methods called from the view-event controller:

`isSelfView(int $blogPostId, ?User $user): bool`
- Returns `true` if the authenticated user is the author of the blog post

`checkManipulation(string $fingerprint, string $ip, int $blogPostId): ?string`
- Returns a `flag_reason` string if abuse detected, `null` if clean
- Checks:
  - **Velocity**: same `visitor_fingerprint` has > 5 view events across different posts in last 1 hour
  - **IP rate**: same `visitor_ip` has > 20 total events in last 1 hour
- If flagged: dispatches `SuspiciousViewActivityAlert` to admin email

`isWithin24HourWindow(string $fingerprint, int $blogPostId): bool`
- Returns `true` if a qualified view already exists for this fingerprint + post in the last 24 hours

---

### 7.2 Qualified View Controller

**File**: `[NEW] app/Http/Controllers/Api/Author/QualifiedViewController.php`

Invokable controller — `POST /api/author/posts/{blogPostId}/view-event` (public, no auth)

Logic:
1. Validate payload: `read_seconds` (integer, min:0), `scroll_depth` (numeric, min:0, max:100), `visitor_fingerprint` (string, max:255)
2. Load the `BlogPost` — must exist and have `author_id` set (only tracks author-submitted content)
3. Load linked `ContentSubmission` to get `topic_id` and therefore the blog post's reading time
4. **Self-view check**: If request is authenticated and `AuthorViewSecurityService::isSelfView()` → return `200 { qualified: false, reason: 'self_view' }` silently
5. **24-hour check**: `AuthorViewSecurityService::isWithin24HourWindow()` → if already qualified today, return `200 { qualified: false, reason: 'already_counted' }`
6. **Manipulation check**: `AuthorViewSecurityService::checkManipulation()` → if flagged, set `is_flagged = true`, `flag_reason` and save, return `200 { qualified: false, reason: 'flagged' }`
7. Upsert `AuthorQualifiedView` (find by `[visitor_fingerprint, blog_post_id]` or create):
   - Update `read_seconds`, `scroll_depth`, `visitor_ip`
8. **Qualification check**:
   - Calculate `required_read_seconds = BlogPost->reading_time * 60 * 0.5` (50% of reading time in seconds)
   - If `read_seconds >= required_read_seconds` AND `scroll_depth >= 50` → set `is_qualified = true`, `qualified_at = now()`
9. Return `{ qualified: bool, read_seconds, scroll_depth }`

---

## Phase 8 — Wallet Earnings Scheduler

> **Goal**: Implement the daily scheduled job that calculates view earnings and credits author wallets.

---

### 8.1 Earnings Job

**File**: `[NEW] app/Jobs/ProcessAuthorQualifiedViewEarnings.php`

Entire `handle()` wrapped in `try...catch` with `Log::error` on failure.

Logic:
1. Query all `author_qualified_views` where `is_qualified = true` AND `earnings_processed_at IS NULL` AND `is_flagged = false`
2. Group results by `[author_id, blog_post_id]`
3. For each group:
   - Resolve the `ContentSubmission` linked to this `blog_post_id` to get `topic_id`
   - Load `AuthorTopic` to get `views_amount_per_100`
   - Load `Author` with `wallet`
   - Calculate: `$batches = floor($viewCount / 100)` — only whole completed multiples of 100 paid per run
   - If `$batches < 1` → skip (remainder carries to next run)
   - `$earningAmount = $batches * $topic->views_amount_per_100`
   - Call `$author->wallet->credit($earningAmount, 'view_earnings', "View earnings: {$batches * 100} qualified views", null)`
   - Mark only the views counted (`$batches * 100` views) with `earnings_processed_at = now()`
4. Log total authors processed and total amount credited

**File**: `[MODIFY] routes/console.php`

Register daily schedule:
```php
Schedule::job(new \App\Jobs\ProcessAuthorQualifiedViewEarnings())
    ->daily()
    ->name('process-author-view-earnings')
    ->withoutOverlapping();
```

---

## Phase 9 — Frontend: Author Portal (Next.js)

> **Goal**: Build the complete author-facing UI at `/author/...`.

---

### 9.1 Author Layout

**File**: `[NEW] app/author/layout.tsx`
- Server component wrapper with auth check (redirects to login if not author)
- Sidebar navigation with items:
  - Dashboard `/author`
  - Profile `/author/profile`
  - Topics `/author/topics` (hidden/disabled if not approved)
  - Submit Content `/author/submit` (hidden/disabled if not approved)
  - My Submissions `/author/submissions`
  - Analytics `/author/analytics`
  - Wallet & Payments `/author/wallet`
- Reads auth state from API (`/api/auth/me`) to detect `is_approved`, `profile_complete`
- Shows approval status badge in sidebar header

---

### 9.2 Registration Page

**File**: `[NEW] app/author/register/page.tsx`

Fields:
- **Full Name** — text input with hint: *"Firstname must come first, Surname/Lastname must come last"*
- **Email** — email input
- **Password** + **Confirm Password**
- **Phone** — country code selector (prefixed dial code) + number input
- **Country** — dropdown populated from `GET /api/countries`, auto-selected from IP
- **About Your Writing Skill** — textarea with real-time character counter showing `NNN / 300 characters`, submit disabled until min 300 reached

On success → redirect to `/verify-email` (existing flow).

---

### 9.3 Dashboard Page

**File**: `[NEW] app/author/page.tsx`

Fetches `GET /api/author/dashboard`.

UI blocks:
- **Approval status banner** — amber banner `"Your account is pending admin approval"` if `is_approved = false`; green badge `"Approved Author"` if approved
- **Payment info banner** — dismissable blue banner `"Please add your payment details to receive earnings"` shown when `payment_info_complete = false`. Banner is only dismissed for the session (reappears on next login if still missing)
- **Stats cards**: Wallet Balance, Total Earned, Total Paid, Total Approved Posts, Total Qualified Views
- **Recent Submissions table**: title, topic, status badge, date

---

### 9.4 Profile Page

**File**: `[NEW] app/author/profile/page.tsx`

Fetches `GET /api/author/profile`. Posts to `POST /api/author/profile`.

Fields:
- Avatar upload (image preview)
- Author Name (public display name)
- Title (e.g. "Senior Editor")
- Specialty (e.g. "Tech & Career")
- About (biography)
- Social Media Links — dynamic list, minimum 2 entries enforced client-side

Profile completeness bar shown at top. If incomplete, a persistent alert explains that all sections must be completed before accessing other features.

---

### 9.5 Topics Page

**File**: `[NEW] app/author/topics/page.tsx`

Fetches `GET /api/author/topics`. Requires approved author (frontend guard + API 403 handling).

Displays topic cards with:
- Category badge
- Topic title + description
- Available slots indicator (e.g. `3 of 5 slots remaining`)
- Min word count
- Accepted plagiarism % (labelled as reviewer guideline)
- Earnings on approval (USD)
- Earnings per 100 views (USD)
- **Select Topic** button — disabled if already selected or no slots remain

---

### 9.6 Content Submission Page

**File**: `[NEW] app/author/submit/page.tsx`

Fetches author's selected topics. Posts to `POST /api/author/submissions`.

Fields:
- Topic selector (from author's active selections)
- Category (auto-filled from topic)
- Title
- Rich text content editor
- Live word count vs topic `min_words` (colour-coded)
- Featured image upload — client-side enforces: WEBP only, 6:9 aspect ratio check, max 500KB

On successful submit:
- A **Similarity Results Modal** appears showing matched active blog posts with percentages, or `"No Similarity Found"`. Modal has a dismiss/acknowledge button.

---

### 9.7 Submissions List & Detail

**File**: `[NEW] app/author/submissions/page.tsx`
- Table: title, topic, status badge (pending / approved / rejected), word count, submitted date
- Row click navigates to detail

**File**: `[NEW] app/author/submissions/[id]/page.tsx`
- Full submission detail: title, content preview, topic, status
- If `status = rejected`:
  - Displays `rejection_note` in a styled alert box
  - Shows `"Resubmission allowed"` or `"Resubmission not allowed"` based on `can_resubmit`

---

### 9.8 Analytics Page

**File**: `[NEW] app/author/analytics/page.tsx`

Fetches `GET /api/author/analytics`.

- Table of approved posts: title, total qualified views, estimated view earnings
- Summary totals at the top

---

### 9.9 Wallet & Payments Page

**File**: `[NEW] app/author/wallet/page.tsx`

Fetches `GET /api/author/wallet`, `/api/author/wallet/transactions`, `/api/author/payments`, `/api/author/payment-info`.

UI blocks:
- **Balance cards**: Current Balance, Total Earned, Total Paid
- **Threshold progress bar**: progress toward `author_payout_threshold`
- **Wallet Transactions table**: type (credit/debit), source, amount, balance before/after, description, date
- **Payment History table**: channel, amount, reference, status (pending / paid), date
- **Payment Information section**: two sub-sections always shown — Bank Details (name, account number, account name, SWIFT) and PayPal (email). Both editable via `POST /api/author/payment-info`

---

### 9.10 Qualified View Tracker Component

**File**: `[NEW] components/AuthorQualifiedViewTracker.tsx`

Client component. Receives `blogPostId` and `readingTimeMinutes` as props. Only renders/activates when the blog post has an `author_id`.

Behaviour:
- Generates `visitor_fingerprint = btoa(navigator.userAgent + screen.width + screen.height + Intl.DateTimeFormat().resolvedOptions().timeZone)`
- Starts a timer on mount
- Uses `IntersectionObserver` on a hidden 50%-page-depth marker div
- Every 10 seconds, sends `POST /api/author/posts/{blogPostId}/view-event` with `{ read_seconds, scroll_depth, visitor_fingerprint }`
- Stops sending once server returns `qualified: true`
- No PII stored; fingerprint is not reversible

Embed in the existing blog post page component.

---

## Phase 10 — Frontend: Admin Extensions

> **Goal**: Extend the existing admin panel with author management, topic CRUD, submission review, and payment recording.

---

### 10.1 Author Management Extensions

**File**: `[MODIFY] app/admin/authors/page.tsx`
- Add **"Pending Approval"** tab that fetches `GET /api/admin/authors/pending`
- Add **Approve** button per row (calls `POST /api/admin/authors/{id}/approve`)
- Extend author list to show `is_approved` status badge, wallet balance

**File**: `[NEW] app/admin/authors/pending/page.tsx`
- Dedicated pending approvals list with author name, email, registration date, writing_skill preview

---

### 10.2 Author Topics

**File**: `[NEW] app/admin/author-topics/page.tsx`
- Table: topic title, category, available slots, amount (USD), views per 100 (USD), min words, plagiarism %, active status
- **Create Topic** button opens inline form or slide-over panel
- Edit / Delete per row

**File**: `[NEW] app/admin/author-topics/[id]/page.tsx`
- Full edit form for all topic fields

---

### 10.3 Content Submissions Review

**File**: `[NEW] app/admin/content-submissions/page.tsx`
- Filter tabs: All / Pending / Approved / Rejected
- Table: title, author name, topic, word count, status badge, submitted date
- Row click navigates to review

**File**: `[NEW] app/admin/content-submissions/[id]/page.tsx`

Review page layout:
- **Left panel**: full content render, featured image, word count, excerpt
- **Right panel**:
  - Author info (name, email, profile link)
  - Topic info including `accepted_plagiarism_percentage` (admin uses this as their plagiarism review guideline)
  - Similarity results: list of matched blog posts with similarity scores or `"No Similarity Found"`
  - **Approve** button → confirms and calls `POST /api/admin/content-submissions/{id}/approve`
  - **Reject** button → opens modal:
    - Rejection note textarea (required)
    - Toggle: `"Allow author to resubmit"` (boolean)
    - Confirm reject → calls `POST /api/admin/content-submissions/{id}/reject`

---

### 10.4 Author Payment Management

**File**: `[NEW] app/admin/author-payments/page.tsx`

Table of registered authors with:
- Name, email
- Wallet balance (USD), total earned, total paid
- Payment info summary (bank ✓ / PayPal ✓)
- Threshold status indicator (green = reached, amber = below)
- **Record Payment** button → opens modal:
  - Amount (USD)
  - Payment channel: Bank / PayPal
  - Reference number (optional)
  - Admin note (optional)
  - Calls `POST /api/admin/author-payments/{authorId}`

**File**: `[NEW] app/admin/author-payments/[authorId]/page.tsx`

Author payment detail:
- Author info header
- Payment info: full bank details + PayPal email
- **Wallet Transactions** table: all credits and debits with balance snapshots
- **Payment History** table: all recorded payouts with reference, channel, status

---

## Verification (Manual)

No automated tests. Manual verification checklist per phase:

| Phase | Check |
|-------|-------|
| P1 | `docker compose exec app php artisan migrate` runs without errors. All tables exist with correct columns |
| P2 | Tinker: create Author → wallet auto-creates. Call `$wallet->credit(10, 'content_approval', 'test', null)` → balance = 10, transaction record created |
| P3 | `POST /api/author/register` → user created with `account=4`, verification email dispatched, wallet + payment_info records created |
| P4 | Trigger each email manually in Tinker → email received, renders correctly using the `layouts.email` template |
| P5 | Full author journey: register → verify → login → complete profile → profile gate works → topic visible → select topic → submit content → similarity modal shown → admin email received |
| P6 | Admin: approve author → email sent. Create topic → visible to author. Review submission → approve → blog post created, wallet credited. Reject → rejection note shown to author |
| P7 | Post heartbeats → qualified after thresholds met. Same fingerprint within 24h → not counted again. Author self-view → not counted. Rapid views → flag set, admin email sent |
| P8 | Run `docker compose exec app php artisan schedule:run` → qualified views processed, wallet credited, `earnings_processed_at` stamped |
| P9 | All author portal pages render, profile gate redirects, payment banner shows/hides correctly, similarity modal appears on submission |
| P10 | Admin topics CRUD works. Submission review approve/reject flows work. Payment recording debits wallet and creates transaction record |
