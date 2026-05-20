# Phase 8: Resume Builder & PDF Service

## Goal
Implement the core "Lead Magnet" to capture user data and provide high-value utility.

## Scope
*   Users can create and edit a resume in the browser with a live preview.
*   Users can export the resume as a PDF via an asynchronous backend pipeline.
*   Resume exports are gated by an interstitial ad step.
*   Users receive real-time status updates while the PDF is being generated.
*   Anonymous users are allowed, but must provide an email address before downloading.

## 1. Resume Builder (Section 3)
*   Next.js multi-step form for career history input.
*   **Live Preview:** Real-time rendering using Tailwind CSS.
*   **Monetization Gate:** Interstitial ads triggered before download.

### 1.1 User Flow
1.  Landing CTA leads to `/resume`.
2.  Multi-step form captures:
    *   Personal details
    *   Summary
    *   Work experience
    *   Education
    *   Skills
    *   Projects (optional)
    *   Certifications (optional)
3.  Live preview updates on every change (debounced).
4.  User clicks "Download PDF":
    *   If not authenticated, prompt for email capture.
    *   Show interstitial ad screen.
    *   Dispatch PDF generation request.
5.  Frontend shows progress and receives completion event.

### 1.2 Data Model
*   Persist resumes in Laravel with a JSON schema:
    *   `resumes`: `id`, `user_id` (nullable), `email` (nullable), `title`, `data` (JSON), `template` (string), `version` (int), `created_at`, `updated_at`.
*   Persist export attempts:
    *   `resume_exports`: `id`, `resume_id`, `status` (queued|processing|ready|failed), `pdf_path` (nullable), `error` (nullable), `requested_ip`, `user_agent`, `created_at`, `updated_at`.

### 1.3 Frontend Requirements
*   **Routes:** Implement a dedicated resume app route group (e.g. `(resume)/resume/page.tsx`).
*   **State:** Form state is resilient to refresh via server persistence and/or local storage.
*   **Validation:** Required fields per section; block export if minimum dataset is incomplete.
*   **Templates:** Start with 1 template; structure UI to allow future templates.
*   **Accessibility:** Keyboard navigable stepper and proper form labels.

### 1.4 Lead Capture & Monetization Gate
*   Require email collection for anonymous users before allowing export.
*   Interstitial ad screen rules:
    *   Must be shown before the backend job is dispatched.
    *   Must not block paying users if a paid tier is introduced later.
    *   Must be measurable (conversion tracking in Phase 10).

## 2. PDF Engine (Section 6.8)
*   **Browsershot:** High-quality PDF generation using Chromium.
*   **Queue Architecture:** All generations must run through the Horizon queue.
*   **Infrastructure:** Connect to a persistent `browserless/chrome` container for performance.
*   **Notifications:** Use **Laravel Reverb** to notify the frontend when the PDF is ready.

### 2.1 Generation Pipeline
*   PDF generation is asynchronous and idempotent per `resume_exports.id`.
*   Steps:
    1.  Create `resume_exports` row in `queued`.
    2.  Horizon job moves it to `processing`.
    3.  Job renders an internal HTML page for the resume template.
    4.  Browsershot generates a PDF and saves it to storage.
    5.  Mark export `ready` and broadcast event.
    6.  On failure, mark `failed` and broadcast error state.

### 2.2 Backend Endpoints
*   `POST /api/resumes` create a resume.
*   `PUT /api/resumes/{id}` update resume data.
*   `POST /api/resumes/{id}/exports` request PDF generation (creates export + dispatches job).
*   `GET /api/resume-exports/{id}` poll status (fallback if websocket is unavailable).
*   `GET /api/resume-exports/{id}/download` download ready PDF (authorized + rate limited).

### 2.3 Reverb Events
*   Broadcast on a per-export channel (scoped to user/session):
    *   `ResumeExportQueued`
    *   `ResumeExportProcessing`
    *   `ResumeExportReady` (includes download URL)
    *   `ResumeExportFailed` (includes user-safe message)

### 2.4 Storage & Retention
*   Store generated PDFs in object storage (or local disk in dev) behind signed URLs.
*   Retention policy:
    *   PDFs expire after a fixed window (e.g. 7 days) unless user is authenticated.
    *   A scheduled cleanup job deletes expired PDFs and old `resume_exports` records.

### 2.5 Reliability & Abuse Controls
*   Rate limit export requests per IP/user.
*   Enforce max payload size for resume JSON.
*   Ensure exports are only downloadable by the exporting user/session.
*   Add basic observability:
    *   Horizon tags include `resume_id` and `export_id`.
    *   Log job duration and Chromium failures.

## 3. Acceptance Criteria
*   Resume form supports create/edit with live preview and does not lose data on refresh.
*   Clicking download triggers the interstitial gate before job dispatch.
*   PDF generation runs only on Horizon and never blocks a web request.
*   Frontend receives real-time status via Reverb and provides polling fallback.
*   Generated PDFs are stored securely and can be downloaded only by the correct user/session.
*   Failed exports surface a user-friendly error state and are retriable.
