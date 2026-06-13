# CareerFlow ATS — Final Implementation Plan
> All product decisions from both review sessions are locked in.  
> This document is the single source of truth before coding begins.

---

## Stack Context

| Layer | Technology |
|---|---|
| Backend | Laravel (PHP-FPM), PostgreSQL, Redis, Horizon (queue), Reverb (WebSocket) |
| Frontend | Next.js (TypeScript) |
| Employer portal | `/company/*` |
| Candidate portal | `/candidate/*` |
| **Interviewer portal** | `/interviewer/*` (separate route, own restricted layout) |
| Infrastructure | Docker Compose in `careerbk/docker-compose.yml` — postgres, redis, app, web (nginx), queue, scheduler, reverb, scraper, browserless, **+ piston (new)** |
| Notifications | Brevo Email API only — addable later |
| Auth | Laravel Sanctum · `User.account` encodes role: `1` = candidate, `2` = employer, `3` = **interviewer (new)**, `5`/`9` = admin |
| PDF Generation | Existing **Browserless** container (Chrome headless) |

---

## All Confirmed Decisions

| Topic | Final Decision |
|---|---|
| Pipeline migration | Clean break. No parallel column. Replace `job_applications.stage` directly — data volume is not significant. |
| Admin job posting | **Unchanged.** Admin job management (`/admin/jobs`) stays exactly as-is. No pipeline wizard forced on admin. |
| Pipeline lock | Lock pipeline from further editing once the first candidate application enters the job. |
| Assessment re-attempt | `max_attempts` and `question_count` both configured per assessment at creation/edit time. |
| Question organisation | Separate `question_groups` table (e.g. "Software Developer", "Marketing"). Questions carry a `group_id`. Employer selects groups when building an assessment; all questions in those groups are loaded for checkbox selection. |
| Question bank access | When building an assessment, employer sees a **combined view** of global groups (always visible) + company private groups (visible only if `question_bank` plan feature is enabled). Both sources appear together in one filterable list — employer can pick from either. |
| Offer stage | Full offer letter: company-branded HTML + PDF rendered by existing Browserless. Candidate digitally accepts or rejects. |
| Video interview stage | Stage type exists as `video_offline` — shows placeholder instructions to candidate, recruiter marks it complete manually. |
| Candidate portal | Update `/candidate/applications` to consume pipeline stage names from API — no more hardcoded enum labels. |
| Plan features | Replace `pricing_plans.features` JSON blob with a proper `plan_features` table (key-value pairs). |
| Proctoring storage | Laravel filesystem — `local` disk by default, switchable to `s3` via `FILESYSTEM_DISK` env var. |
| Code execution | Piston added as a new named service inside the **existing** `docker-compose.yml`. Same internal Docker network, never port-exposed publicly. |
| Notifications | Brevo Email API only. |
| Analytics | New `AnalyticsController` under `app/Http/Controllers/Api/Employer/`. |
| Kanban | Must work as intended after migration. Clean change permitted. |
| Interviewer onboarding | Employer **creates** interviewers directly (name, email, password). Employer can reset their password at any time. No email-invite flow — direct account creation. |
| Offer letter PDF | Uses the **existing Browserless** container already in docker-compose. No new tooling. |

---

## Part 1 — Database Design

### 1.1 Replace: `plan_features` Table

**Action**: Drop `pricing_plans.features` JSON column. Create a proper relational table.

```
plan_features
────────────────────────────────────────────────────
id                  bigint PK
pricing_plan_id     bigint FK → pricing_plans.id  (onDelete cascade)
key                 varchar(100)
value               varchar(255)   — "true"/"false" for booleans, "5" for integers
created_at / updated_at
UNIQUE(pricing_plan_id, key)
```

**Canonical Feature Key Registry** — every key that will ever be checked:

| Key | Type | Meaning |
|---|---|---|
| `ats_enabled` | bool | ATS module is accessible at all |
| `active_jobs_limit` | int | Max concurrent active job postings |
| `custom_pipelines` | bool | Employer can create/customise pipeline templates |
| `quiz_assessments` | bool | Quiz-type assessments allowed |
| `coding_assessments` | bool | Coding assessments allowed |
| `question_bank` | bool | Company question bank access |
| `global_question_bank` | bool | Platform-wide question bank (admin-managed) |
| `snapshot_proctoring` | bool | Webcam snapshot proctoring |
| `video_proctoring` | bool | Continuous video proctoring |
| `advanced_analytics` | bool | ATS analytics dashboard |
| `interviewer_limit` | int | Max number of interviewer accounts per company |
| `offer_letters` | bool | Digital offer letter generation |

**Migration strategy**:
1. Create `plan_features` table.
2. Data migration: read each `pricing_plans.features` JSON object, insert one row per key into `plan_features`.
3. Drop `pricing_plans.features` column.
4. Refactor `CompanySubscription::hasFeature()` and `getLimit()` to query `plan_features` via join.
5. Create `FeatureRegistry` class with all keys as constants — no magic strings anywhere in ATS code.

---

### 1.2 New: Pipeline System

> **Note**: Admin job posting workflow is entirely separate and **not touched** by this design. Pipelines only apply to employer-created jobs via the ATS wizard.

```
recruitment_pipelines
────────────────────────────────────────────────────
id                  bigint PK
company_id          bigint FK → companies.id nullable  — null = global template (admin-managed)
name                varchar(150)
is_template         boolean default false
is_locked           boolean default false              — set true when first application enters
created_at / updated_at

pipeline_stages
────────────────────────────────────────────────────
id                  bigint PK
pipeline_id         bigint FK → recruitment_pipelines.id  (onDelete cascade)
name                varchar(150)
type                enum:
                      'application'   — initial submission
                      'review'        — manual HR review
                      'quiz'          — quiz assessment
                      'coding'        — coding assessment
                      'assignment'    — take-home task
                      'interview'     — scheduled interview
                      'video_offline' — video interview (offline/manual)
                      'approval'      — internal decision
                      'offer'         — offer issuance
                      'custom'        — employer-defined
order               smallint
progression_mode    enum('manual','automatic','hybrid') default 'manual'
min_score           smallint nullable   — threshold for automatic/hybrid progression
is_required         boolean default true
created_at / updated_at
```

---

### 1.3 Modify: `job_postings`

Add columns:
```
pipeline_id           bigint FK → recruitment_pipelines.id nullable
pipeline_snapshot     jsonb nullable    — frozen copy of stage config saved at publish time
```

---

### 1.4 Modify: `job_applications`

Remove: `stage` varchar/enum column  
Add:
```
pipeline_stage_id     bigint FK → pipeline_stages.id nullable
```

---

### 1.5 New: Candidate Timeline

Every meaningful action on an application is appended here automatically.

```
candidate_timeline_events
────────────────────────────────────────────────────
id                  bigint PK
application_id      bigint FK → job_applications.id  (onDelete cascade)
event_type          varchar(80)
                    — 'applied', 'stage_moved', 'assessment_assigned',
                      'assessment_started', 'assessment_submitted', 'assessment_graded',
                      'interview_scheduled', 'interview_completed', 'interview_cancelled',
                      'offer_issued', 'offer_accepted', 'offer_rejected', 'rejected'
metadata            jsonb nullable   — contextual payload (stage name, score, interview time, etc.)
performed_by        bigint FK → users.id nullable    — null = system-generated event
created_at          timestamp
```

---

### 1.6 New: Question Groups & Assessment Questions

> Questions are not tied directly to a single assessment. They live in groups. Employers pick groups when building an assessment, then hand-pick individual questions from within those groups.  
> **Global groups** are managed exclusively by admins. Employers have **read-only** access to global groups and questions — they can browse and select from them, but cannot create, edit, archive, or delete anything in a global group.

```
question_groups
────────────────────────────────────────────────────
id                  bigint PK
company_id          bigint FK → companies.id nullable  — null = global group (admin-managed)
name                varchar(150)   — e.g. "Software Developer", "Data Analysis", "Leadership"
description         text nullable
created_at / updated_at

assessment_questions
────────────────────────────────────────────────────
id                  bigint PK
question_group_id   bigint FK → question_groups.id  (onDelete cascade)
company_id          bigint FK → companies.id nullable  — null = global question
is_global           boolean default false
type                enum('multiple_choice','multiple_select','true_false',
                         'short_answer','essay','coding_challenge')
prompt              text
options             jsonb nullable        — array of option strings for MC/MS
correct_answer      jsonb nullable        — NEVER sent to frontend in any response
explanation         text nullable
score               smallint default 2   — point value of this question (configurable per question)
difficulty          enum('easy','medium','hard') default 'medium'
language            varchar(30) nullable  — for coding_challenge only (php, js, python, go…)
starter_code        text nullable         — boilerplate shown to candidate
is_archived         boolean default false
created_at / updated_at

assessment_test_cases
────────────────────────────────────────────────────
id                  bigint PK
question_id         bigint FK → assessment_questions.id  (onDelete cascade)
input               text
expected_output     text
is_hidden           boolean default false   — hidden test cases never sent to frontend
created_at / updated_at
```

**Assessment builder flow** (employer UX):
1. Employer opens assessment builder.
2. Question browser shows a **combined list**: global groups (read-only, always visible) + company private groups (visible only if `question_bank` feature is enabled on plan).
3. Employer filters by one or more groups — can mix global and private freely.
4. All non-archived questions from selected groups load in a checkboxed list, each showing its **score value** (default 2 pts, editable per question).
5. Employer checks which specific questions to include.
6. Selected question IDs are saved to `assessment_selected_questions` pivot table (below).
7. Employer sets `question_count` — how many of these are served randomly per attempt.
8. Total possible score is calculated automatically from selected questions' `score` values.

> **Essay questions**: since there is no auto-gradable correct answer, the recruiter reviews the candidate's essay response on the candidate detail page and manually enters the score (0 up to the question's configured `score` value). All other question types are auto-graded server-side.

```
assessment_selected_questions  (pivot)
────────────────────────────────────────────────────
id                  bigint PK
assessment_id       bigint FK → assessments.id  (onDelete cascade)
question_id         bigint FK → assessment_questions.id  (onDelete cascade)
UNIQUE(assessment_id, question_id)
```

---

### 1.7 New: Assessments

```
assessments
────────────────────────────────────────────────────
id                  bigint PK
company_id          bigint FK → companies.id
pipeline_stage_id   bigint FK → pipeline_stages.id nullable
title               varchar(200)
type                enum('quiz','coding','assignment')
description         text nullable
instructions        text nullable
time_limit_minutes  smallint nullable
max_attempts        smallint default 1          — configured at creation
question_count      smallint nullable           — how many Qs to serve per attempt (random sample)
pass_score          smallint nullable           — pass threshold as percentage (0–100)
proctoring_mode     enum('disabled','snapshot','video') default 'disabled'
is_active           boolean default true
created_at / updated_at

candidate_attempts
────────────────────────────────────────────────────
id                  bigint PK
application_id      bigint FK → job_applications.id  (onDelete cascade)
assessment_id       bigint FK → assessments.id
attempt_number      smallint default 1
status              enum('pending','in_progress','submitted','graded','expired')
started_at          timestamp nullable
submitted_at        timestamp nullable
expires_at          timestamp nullable
score               decimal(5,2) nullable       — computed server-side only
passed              boolean nullable
grading_metadata    jsonb nullable              — per-question breakdown (no correct answers)
proctoring_session_id bigint FK → proctoring_sessions.id nullable
created_at / updated_at

attempt_answers
────────────────────────────────────────────────────
id                  bigint PK
attempt_id          bigint FK → candidate_attempts.id  (onDelete cascade)
question_id         bigint FK → assessment_questions.id
answer              jsonb                        — candidate's response
code_output         text nullable                — stdout from Piston
execution_time_ms   integer nullable
memory_used_kb      integer nullable
is_correct          boolean nullable             — set during server-side grading
score               decimal(5,2) nullable
created_at / updated_at
```

---

### 1.8 New: Proctoring

```
proctoring_sessions
────────────────────────────────────────────────────
id                  bigint PK
attempt_id          bigint FK → candidate_attempts.id  (onDelete cascade)
mode                enum('snapshot','video')
storage_disk        varchar(20) default 'local'  — records disk used ('local' or 's3')
created_at / updated_at

proctoring_events
────────────────────────────────────────────────────
id                  bigint PK
session_id          bigint FK → proctoring_sessions.id  (onDelete cascade)
event_type          enum:
                      'snapshot'
                      'video_chunk'
                      'tab_switch'
                      'window_blur'
                      'camera_disconnect'
                      'mic_disconnect'
file_path           varchar(500) nullable
metadata            jsonb nullable
occurred_at         timestamp
```

---

### 1.9 New: Interviews

```
interviews
────────────────────────────────────────────────────
id                  bigint PK
application_id      bigint FK → job_applications.id  (onDelete cascade)
pipeline_stage_id   bigint FK → pipeline_stages.id
type                enum('external','physical','video_offline')
scheduled_at        timestamp
duration_minutes    smallint nullable
meeting_link        varchar(500) nullable     — Zoom/Teams/Meet URL
physical_address    text nullable
notes               text nullable
status              enum('scheduled','completed','cancelled','no_show') default 'scheduled'
completed_at        timestamp nullable
created_at / updated_at

interview_interviewers  (pivot)
────────────────────────────────────────────────────
id                  bigint PK
interview_id        bigint FK → interviews.id  (onDelete cascade)
user_id             bigint FK → users.id
```

---

### 1.10 New: Interviewer Accounts

Interviewers are full `User` records created directly by the employer. They log in via the standard login page and are routed to `/interviewer/*`.

```
company_interviewers
────────────────────────────────────────────────────
id                  bigint PK
company_id          bigint FK → companies.id  (onDelete cascade)
user_id             bigint FK → users.id  (onDelete cascade)
created_at / updated_at
UNIQUE(company_id, user_id)
```

- `User.account = 3` = interviewer role (new constant).
- Employer creates them via the portal: name, email, password (employer sets initial password).
- Employer can reset their password at any time via `InterviewerController`.
- Interviewers can only see applications where they appear in `interview_interviewers`.
- Gate: `interviewer_limit` feature key enforced on creation.

---

### 1.11 New: Team Collaboration

```
application_notes
────────────────────────────────────────────────────
id                  bigint PK
application_id      bigint FK → job_applications.id  (onDelete cascade)
author_id           bigint FK → users.id
body                text
tagged_user_ids     jsonb nullable    — array of user IDs tagged in the note
created_at / updated_at

application_ratings
────────────────────────────────────────────────────
id                  bigint PK
application_id      bigint FK → job_applications.id  (onDelete cascade)
rated_by            bigint FK → users.id
rating              smallint     — 1 to 5
feedback            text nullable
created_at / updated_at
UNIQUE(application_id, rated_by)
```

---

### 1.12 New: Offer Letters

```
offer_letters
────────────────────────────────────────────────────
id                  bigint PK
application_id      bigint FK → job_applications.id  (onDelete cascade)
issued_by           bigint FK → users.id
salary_offered      decimal(15,2) nullable
currency            varchar(10) nullable
start_date          date nullable
letter_body         text              — rich HTML, pre-filled with company info
pdf_path            varchar(500) nullable   — stored via configured filesystem disk
status              enum('draft','issued','accepted','rejected') default 'draft'
candidate_response_at  timestamp nullable
issued_at           timestamp nullable
created_at / updated_at
```

---

## Part 2 — Backend Architecture

### 2.1 New Eloquent Models

| Model | Path |
|---|---|
| `PlanFeature` | `app/Models/PlanFeature.php` |
| `RecruitmentPipeline` | `app/Models/RecruitmentPipeline.php` |
| `PipelineStage` | `app/Models/PipelineStage.php` |
| `CandidateTimelineEvent` | `app/Models/CandidateTimelineEvent.php` |
| `QuestionGroup` | `app/Models/QuestionGroup.php` |
| `AssessmentQuestion` | `app/Models/AssessmentQuestion.php` |
| `AssessmentTestCase` | `app/Models/AssessmentTestCase.php` |
| `Assessment` | `app/Models/Assessment.php` |
| `CandidateAttempt` | `app/Models/CandidateAttempt.php` |
| `AttemptAnswer` | `app/Models/AttemptAnswer.php` |
| `ProctoringSession` | `app/Models/ProctoringSession.php` |
| `ProctoringEvent` | `app/Models/ProctoringEvent.php` |
| `Interview` | `app/Models/Interview.php` |
| `CompanyInterviewer` | `app/Models/CompanyInterviewer.php` |
| `ApplicationNote` | `app/Models/ApplicationNote.php` |
| `ApplicationRating` | `app/Models/ApplicationRating.php` |
| `OfferLetter` | `app/Models/OfferLetter.php` |

### 2.2 New/Modified Services

| Service | Action | Purpose |
|---|---|---|
| `FeatureRegistry` | **NEW** | Constants class — all canonical feature key strings |
| `SubscriptionService` | **MODIFY** | Switch from JSON blob to `plan_features` table |
| `PipelineService` | **NEW** | Create from template, lock pipeline, validate stage transitions |
| `TimelineService` | **NEW** | Append events to `candidate_timeline_events` — called from all action points |
| `AssessmentService` | **NEW** | Assign, sample questions, open attempt, auto-grade |
| `CodeExecutionService` | **NEW** | HTTP client wrapper for Piston API (internal Docker network) |
| `ProctoringService` | **NEW** | Disk-agnostic upload (local/S3) + log events |
| `InterviewService` | **NEW** | Schedule, notify, complete/cancel |
| `OfferLetterService` | **NEW** | Generate branded HTML letter, render PDF via Browserless, store on disk |

### 2.3 New API Controllers

**Under `app/Http/Controllers/Api/Employer/`:**

| Controller | Responsibility |
|---|---|
| `PipelineController` | CRUD pipelines + stages, apply template, reorder stages |
| `QuestionGroupController` | CRUD question groups |
| `AssessmentQuestionController` | CRUD questions within a group |
| `AssessmentController` | CRUD assessments, assign question groups, select questions |
| `AttemptReviewController` | Recruiter: view graded attempts + scores (no correct answers exposed) |
| `ProctoringReviewController` | Recruiter: browse proctoring evidence for an attempt |
| `InterviewController` | Schedule, update, cancel, complete interviews |
| `InterviewerController` | Create interviewer accounts, list, reset password, remove |
| `NoteController` | CRUD notes on applications |
| `RatingController` | Create/update candidate rating |
| `OfferLetterController` | Draft, issue, view offer letters |
| `AnalyticsController` | ATS-specific metrics (new, Employer folder) |

**Under `app/Http/Controllers/Api/Candidate/`:**

| Controller | Action |
|---|---|
| `AttemptController` | Start attempt, submit answers, run code (→ Piston), upload proctor evidence |
| `OfferLetterController` | View offer, accept or reject |

### 2.4 Security Rules (§17) — Non-Negotiable

- `AssessmentQuestion.correct_answer` is **never** included in any API response to a candidate. Grading is always server-side in `AssessmentService`.
- `AssessmentTestCase` rows where `is_hidden = true` are **never** returned to the frontend.
- `CodeExecutionService` calls Piston over the internal Docker network. Piston has **no public port mapping**.
- `ProctoringController` upload endpoint verifies the authenticated user owns the attempt before accepting evidence.
- All critical actions (stage moves, grading, offer issuance, responses) are appended to `candidate_timeline_events`.

---

## Part 3 — Code Execution (Piston) — Step by Step

### What Piston Is

Piston is an open-source code execution engine that runs arbitrary code in isolated containers. It supports PHP, JavaScript, TypeScript, Python, Java, C#, Go, C++, Rust, and more. We run it as our own private container inside the same Docker stack — it is never accessible from the internet.

### Step 1 — Add Piston to `docker-compose.yml`

Add the following service block inside the `services:` section of `careerbk/docker-compose.yml`:

```yaml
piston:
  image: ghcr.io/engineer-man/piston:latest
  container_name: careerflow_piston
  restart: unless-stopped
  privileged: true          # required for sandboxed execution
  tmpfs:
    - /piston/jobs          # all job workspaces live in RAM — destroyed after execution
  environment:
    - PISTON_LIMIT_DISABLE_NETWORKING=true     # no internet access from inside code
    - PISTON_LIMIT_MAX_OUTPUT_SIZE=65536       # 64KB output cap
    - PISTON_LIMIT_MAX_PROCESS_COUNT=64        # process count limit per job
    - PISTON_LIMIT_MAX_OPEN_FILES=256
    - PISTON_RUN_TIMEOUT=10000                 # 10 second execution timeout
    - PISTON_COMPILE_TIMEOUT=15000             # 15 second compile timeout
  networks:
    - default               # same internal Docker network — no host port exposed
```

Piston is available internally at `http://piston:2000`.

### Step 2 — Install Language Runtimes

After `docker compose up`, language runtimes must be installed into Piston once:

```bash
# Run this once after first startup (or add to an init script):
docker exec careerflow_piston \
  curl -s http://localhost:2000/api/v2/runtimes
# Then install each language:
docker exec careerflow_piston ppman install python
docker exec careerflow_piston ppman install javascript
docker exec careerflow_piston ppman install typescript
docker exec careerflow_piston ppman install php
docker exec careerflow_piston ppman install java
docker exec careerflow_piston ppman install go
docker exec careerflow_piston ppman install rust
docker exec careerflow_piston ppman install cpp
```

### Step 3 — `CodeExecutionService` in Laravel

When a candidate clicks "Run Code", this service is called:

```
Request flow:
Candidate browser
  → POST /api/candidate/applications/{id}/attempt/run-code
  → AttemptController (validates: attempt belongs to candidate, attempt is active)
  → CodeExecutionService::execute(language, code, stdin)
  → HTTP POST http://piston:2000/api/v2/execute   ← internal Docker network only
  → Piston runs code in isolated tmpfs container
  → Returns { stdout, stderr, exit_code, execution_time_ms, memory_used_kb }
  → CodeExecutionService returns result to AttemptController
  → AttemptController stores output in attempt_answers
  → Returns { output, stderr, time, memory } to candidate browser
```

The `correct_answer` and hidden test case expected outputs **never travel to the browser**. When grading on submission, `AssessmentService` runs each hidden test case server-side, compares expected vs actual output, and stores `is_correct` in `attempt_answers`.

### Step 4 — Production Note (gVisor)

In development (WSL2), `privileged: true` with `tmpfs` provides adequate isolation.

For production, gVisor (`runsc`) is the recommended runtime — it intercepts syscalls at the kernel boundary. To enable it, configure the Docker host to support the `runsc` runtime and add `runtime: runsc` to the piston service. This is a host-level configuration change, not a code change.

---

## Part 4 — Offer Letter System (Full Flow)

### PDF Engine: Existing Browserless Container

The `careerflow_browserless` container (already in docker-compose) uses headless Chrome. `OfferLetterService` will call it via its HTTP API exactly as the existing resume PDF generation does. No new container or library is needed.

### End-to-End Flow

```
1. Recruiter opens Candidate Detail → Offer tab
2. Offer letter draft form loads:
   - Company name, logo, address pre-filled from companies table
   - Salary, currency, start date — recruiter fills in
   - Rich text letter body — recruiter edits using the **existing rich text editor** already used elsewhere in the project (pre-populated with a branded template)
3. Recruiter clicks "Save Draft" → POST /api/employer/jobs/{job}/applications/{app}/offer
   - offer_letters row created, status = 'draft'
4. Recruiter clicks "Issue Offer"
   - OfferLetterService::generateHtml() → produces styled HTML with company branding
   - OfferLetterService::renderPdf() → POST to browserless with HTML → returns PDF binary
   - PDF stored via Storage::disk() → path saved in offer_letters.pdf_path
   - offer_letters.status → 'issued', offer_letters.issued_at → now()
   - TimelineService appends 'offer_issued' event
   - Brevo email sent to candidate: "You have received an offer for {job title}"
5. Candidate visits /candidate/applications/{id}/offer
   - GET /api/candidate/applications/{id}/offer → returns offer data + PDF download URL
   - Candidate reads offer, clicks Accept or Reject
6. POST /api/candidate/applications/{id}/offer/respond { action: 'accept' | 'reject' }
   - offer_letters.status updated, candidate_response_at set
   - TimelineService appends 'offer_accepted' or 'offer_rejected'
   - Brevo email sent to recruiter with candidate's decision
```

**Gate**: `offer_letters` feature key must be enabled on the company's active plan.

---

## Part 5 — Proctoring Storage

`ProctoringService` always calls:

```php
Storage::disk(config('filesystems.default'))->put($path, $data);
```

- Default: `FILESYSTEM_DISK=local` → files stored under `storage/app/proctoring/{session_id}/`
- Switch to S3: set `FILESYSTEM_DISK=s3` and configure standard `AWS_*` env vars
- `proctoring_sessions.storage_disk` column records which disk was active at session creation — ensures correct retrieval even after a disk config change.

---

## Part 6 — Interviewer Account Management

### Creation Flow (Employer)

```
Employer visits /company/interviewers → "Add Interviewer" button
→ Form: Name, Email, Password
→ POST /api/employer/interviewers
→ InterviewerController:
    1. Check interviewer_limit gate
    2. Create User { name, email, password (hashed), account = 3 }
    3. Create company_interviewers { company_id, user_id }
    4. Brevo email automatically sent to interviewer with their login credentials
→ Interviewer appears in company interviewer list
```

### Password Reset (Employer)

```
Employer clicks "Reset Password" on interviewer row
→ PATCH /api/employer/interviewers/{id}/reset-password { new_password }
→ InterviewerController verifies the user belongs to this company
→ Updates user.password (hashed)
```

### Interviewer Login & Routing

- Interviewer logs in via the standard `/login` page.
- Post-login middleware detects `User.account === 3`.
- Frontend redirects to `/interviewer` dashboard.
- Interviewer can only see applications where they appear in `interview_interviewers`.

---

## Part 7 — Frontend Pages

### Employer Portal (`/company/*`)

| Route | Page |
|---|---|
| `/company/jobs/create` | Multi-step wizard: Job Info → Pipeline → Assessments → Interviews → Review & Publish |
| `/company/jobs/[id]/pipeline` | Stage builder (visual — add/remove/rename/reorder, configure progression rules) |
| `/company/jobs/[id]/candidates` | Kanban board — pipeline stages rendered dynamically from API |
| `/company/jobs/[id]/candidates/[appId]` | Candidate detail: timeline, notes, ratings, assessment results, interview info, offer tab |
| `/company/assessments` | Assessment library (all company assessments) |
| `/company/assessments/create` | Assessment builder — select question groups → pick questions → configure settings |
| `/company/assessments/[id]` | Edit assessment |
| `/company/question-bank` | Question groups list + questions within each group |
| `/company/question-bank/[groupId]` | Questions in a group (create, edit, archive) |
| `/company/interviews` | All scheduled interviews — calendar or list view |
| `/company/interviewers` | Manage interviewer accounts (create, list, reset password, remove) |
| `/company/pipelines` | Pipeline template library (view global templates, create custom) |
| `/company/analytics` | ATS analytics dashboard (plan-gated) |
| `/company/offer-letters` | All issued offer letters with status |

### Candidate Portal (`/candidate/*`)

| Route | Page |
|---|---|
| `/candidate/applications` | Updated to show pipeline stage name from API (not hardcoded enum) |
| `/candidate/applications/[id]` | Full application detail + timeline |
| `/candidate/applications/[id]/assessment` | Exam UI: timer, question list, code editor (for coding type), run/submit buttons |
| `/candidate/applications/[id]/offer` | View offer letter + PDF download + Accept/Reject buttons |

### Interviewer Portal (`/interviewer/*`)

| Route | Page |
|---|---|
| `/interviewer` | Dashboard — only interviews assigned to this user |
| `/interviewer/interviews/[id]` | Interview detail — view candidate info, application notes, mark complete |

---

## Part 8 — API Routes (Complete List)

```
POST   /api/employer/pipelines
GET    /api/employer/pipelines
GET    /api/employer/pipelines/{id}
PUT    /api/employer/pipelines/{id}
DELETE /api/employer/pipelines/{id}
POST   /api/employer/pipelines/{id}/stages
PUT    /api/employer/pipelines/{id}/stages/{stageId}
DELETE /api/employer/pipelines/{id}/stages/{stageId}
POST   /api/employer/pipelines/{id}/stages/reorder

GET    /api/employer/question-groups
POST   /api/employer/question-groups
PUT    /api/employer/question-groups/{id}
DELETE /api/employer/question-groups/{id}
GET    /api/employer/question-groups/{id}/questions
POST   /api/employer/question-groups/{id}/questions
PUT    /api/employer/question-groups/{id}/questions/{qId}
DELETE /api/employer/question-groups/{id}/questions/{qId}

GET    /api/employer/assessments
POST   /api/employer/assessments
GET    /api/employer/assessments/{id}
PUT    /api/employer/assessments/{id}
DELETE /api/employer/assessments/{id}

GET    /api/employer/jobs/{job}/applications/{app}/attempts
GET    /api/employer/jobs/{job}/applications/{app}/attempts/{id}
GET    /api/employer/jobs/{job}/applications/{app}/attempts/{id}/proctoring

GET    /api/employer/jobs/{job}/applications/{app}/interviews
POST   /api/employer/jobs/{job}/applications/{app}/interviews
PUT    /api/employer/jobs/{job}/applications/{app}/interviews/{id}
DELETE /api/employer/jobs/{job}/applications/{app}/interviews/{id}

GET    /api/employer/jobs/{job}/applications/{app}/notes
POST   /api/employer/jobs/{job}/applications/{app}/notes
PUT    /api/employer/jobs/{job}/applications/{app}/notes/{id}
DELETE /api/employer/jobs/{job}/applications/{app}/notes/{id}

GET    /api/employer/jobs/{job}/applications/{app}/ratings
POST   /api/employer/jobs/{job}/applications/{app}/ratings
PUT    /api/employer/jobs/{job}/applications/{app}/ratings/{id}

GET    /api/employer/jobs/{job}/applications/{app}/offer
POST   /api/employer/jobs/{job}/applications/{app}/offer
PUT    /api/employer/jobs/{job}/applications/{app}/offer

GET    /api/employer/jobs/{job}/applications/{app}/timeline

GET    /api/employer/interviewers
POST   /api/employer/interviewers
DELETE /api/employer/interviewers/{id}
PATCH  /api/employer/interviewers/{id}/reset-password

GET    /api/employer/analytics

---

POST   /api/candidate/applications/{id}/attempt/start
POST   /api/candidate/applications/{id}/attempt/submit
POST   /api/candidate/applications/{id}/attempt/run-code
POST   /api/candidate/applications/{id}/attempt/proctor/snapshot
POST   /api/candidate/applications/{id}/attempt/proctor/chunk
POST   /api/candidate/applications/{id}/attempt/proctor/event

GET    /api/candidate/applications/{id}/offer
POST   /api/candidate/applications/{id}/offer/respond

GET    /api/candidate/applications/{id}/timeline
```

---

## Part 9 — Notifications (Brevo Email)

| Trigger | Recipient |
|---|---|
| Assessment assigned to a stage | Candidate |
| Assessment deadline reminder (24h before expiry) | Candidate — via scheduler |
| Assessment submitted by candidate | Recruiter |
| Interview scheduled | Candidate + all assigned interviewers |
| Interview reminder (24h before) | Candidate + interviewers — via scheduler |
| Offer issued | Candidate |
| Candidate accepts or rejects offer | Recruiter |
| Application moved to rejected stage | Candidate |
| Interviewer account created | Interviewer — **automatic** Brevo credentials email |

All scheduled reminders use the existing `careerflow_scheduler` container running `php artisan schedule:work`.

---

## Part 10 — Phased Execution Roadmap

Ordered to avoid breaking anything live, delivering value incrementally.

---

### Phase 1 — Foundation: Plan Features & Data Layer
*No user-facing changes. Pure backend groundwork.*

- [ ] Create `plan_features` table + migrate data from JSON + drop JSON column
- [ ] Create `FeatureRegistry` class with all key constants
- [ ] Refactor `CompanySubscription::hasFeature()` / `getLimit()` to use `plan_features`
- [ ] Run all new migrations: pipelines, stages, timeline, question_groups, assessment_questions, assessments, attempts, answers, test_cases, proctoring, interviews, notes, ratings, offer_letters, company_interviewers
- [ ] Create all new Eloquent models with relationships
- [ ] Modify `job_applications`: drop `stage`, add `pipeline_stage_id FK`
- [ ] Modify `job_postings`: add `pipeline_id FK`, `pipeline_snapshot`
- [ ] Create `PipelineService` with built-in template library (Standard, Technical, Graduate)
- [ ] Create `TimelineService`

---

### Phase 2 — Pipeline System & Job Wizard

- [ ] `PipelineController` (CRUD pipelines + stages, reorder, apply template)
- [ ] Extend `JobController::store()` to accept pipeline selection + save `pipeline_id`
- [ ] Pipeline lock logic: `PipelineService::lockIfCandidatesExist()` triggered on first application
- [ ] Update `ApplicationController::update()` — move applications by `pipeline_stage_id` (not `stage` string)
- [ ] Frontend: Multi-step job creation wizard
- [ ] Frontend: Stage builder UI (`/company/jobs/[id]/pipeline`)
- [ ] Frontend: Refactor Kanban to render pipeline stages dynamically from API
- [ ] Frontend: Update `/candidate/applications` to display pipeline stage name
- [ ] Frontend: Pipeline template library page (`/company/pipelines`)

---

### Phase 3 — Question Bank & Quiz Assessments

- [ ] `PipelineController` (CRUD pipelines + stages, reorder, apply template)
- [ ] Frontend: Pipeline template library page (`/admin/pipelines`). Where admin can manage all pipelines
- [ ] `QuestionGroupController` (CRUD groups — employer + admin global)
- [ ] `AssessmentQuestionController` (CRUD questions within groups)
- [ ] `AssessmentController` (create assessment, select groups, pick questions, configure settings)
- [ ] `AssessmentService`: assign to stage, open attempt, sample `question_count` questions, auto-grade MC/MS/TF
- [ ] `AttemptReviewController` (employer: view scored results — no correct answers exposed)
- [ ] Candidate `AttemptController`: start, answer, submit
- [ ] Essay question flagging: `is_correct = null` until manually graded (manual grading UI in employer candidate detail page)
- [ ] Frontend (employer): Assessment builder + question bank management
- [ ] Frontend (candidate): Exam UI with countdown timer
- [ ] Notifications: assessment assigned, assessment submitted

---

### Phase 4 — Coding Assessments & Piston

- [ ] Add Piston service to `docker-compose.yml`
- [ ] Language runtime installation script (run once post-startup)
- [ ] `CodeExecutionService`: HTTP wrapper for `http://piston:2000/api/v2/execute`
- [ ] `AssessmentTestCase` management in assessment builder (visible + hidden test cases)
- [ ] `run-code` candidate API endpoint: calls Piston, returns stdout/stderr/time/memory
- [ ] Submission grading: run all hidden test cases server-side, compare expected output, store `is_correct`
- [ ] Output size cap enforcement (64KB)
- [ ] Frontend (employer): Coding challenge builder (starter code, test cases)
- [ ] Frontend (candidate): Code editor (Monaco or CodeMirror), run button with live output, submit

---

### Phase 5 — Proctoring

- [ ] `ProctoringService`: disk-agnostic storage via `Storage::disk()`
- [ ] `ProctoringController` (upload snapshot, upload video chunk, log events)
- [ ] Frontend (candidate exam): Webcam snapshot capture on interval (JS `MediaDevices`)
- [ ] Frontend (candidate exam): Video recording via `MediaRecorder` — chunked upload
- [ ] Frontend (candidate exam): `visibilitychange` + `blur` event detection → POST event log
- [ ] Frontend (employer): Proctoring evidence viewer on candidate detail page
- [ ] Feature gate: `snapshot_proctoring` / `video_proctoring` keys

---

### Phase 6 — Interview System & Interviewers

- [ ] `InterviewController` (schedule, update, cancel, complete)
- [ ] `InterviewService` (scheduling logic + notifications)
- [ ] `Employer/InterviewerController` (create with password, list, reset password, remove)
- [ ] User role `account = 3` — interviewer — with post-login routing to `/interviewer/*`
- [ ] `interviewer_limit` gate enforced on interviewer creation. Add interviewer limit to plan features
- [ ] Frontend (employer): Interview scheduling UI on candidate detail page
- [ ] Frontend (employer): `/company/interviewers` management page
- [ ] Frontend (employer): `/company/interviews` calendar/list view
- [ ] Frontend: `/interviewer/*` portal (dashboard + interview detail)
- [ ] Scheduler: interview reminder notifications (24h before)

---

### Phase 7 — Team Collaboration & Offer Letters

- [ ] `NoteController` + `RatingController`
- [ ] `OfferLetterService`: branded HTML generation + Browserless PDF render + disk storage
- [ ] `OfferLetterController` (employer: draft, issue | candidate: view, respond)
- [ ] Frontend (employer): Notes + ratings tab on candidate detail
- [ ] Frontend (employer): Offer letter draft UI (rich text, company info pre-filled)
- [ ] Frontend (candidate): `/candidate/applications/[id]/offer` — view PDF + Accept/Reject
- [ ] Notifications: offer issued, offer response (The notification alert should not be auto. Interviewer/employer must trigger the button)
- [ ] Feature gate: `offer_letters` key (We should add this to plan features seed and update so that admin can configure)

---

### Phase 8 — Timeline, Analytics & Feature Gating UI

- [ ] Wire `TimelineService` into all action points (stages, assessments, interviews, offers)
- [ ] Frontend: Timeline component (employer candidate detail + candidate application detail)
- [ ] `AnalyticsController` (employer): all PRD §15 metrics
  - Applications per job
  - Assessment completion rate + average score
  - Interview conversion rate
  - Time-to-hire (calculated from timeline events)
  - Offer acceptance rate
- [ ] Frontend: `/company/analytics` dashboard
- [ ] Feature gate: `advanced_analytics` key
- [ ] Reusable locked-feature upgrade-prompt component (shown for all gated features)
- [ ] Admin panel: manage `plan_features` rows per pricing plan (replaces JSON editing)

---

## All Decisions Resolved ✅

All design questions have been answered. This document is fully locked. No open items remain.

| # | Question | Resolution |
|---|---|---|
| 1 | Essay question scoring & grading UI | Each question has a `score` column (default 2 pts, configurable). Recruiter manually enters the earned score inline on the candidate detail page for essay responses. |
| 2 | Global question groups visibility | Employers have **read-only** access. They can browse and select from global groups/questions but cannot create, edit, archive, or delete anything in a global group. |
| 3 | Interviewer credentials email | **Automatic.** A Brevo email with login credentials is always sent when an interviewer account is created. |
| 4 | Offer letter rich text editor | Use the **existing rich text editor** already present in the project. No new dependency. |
