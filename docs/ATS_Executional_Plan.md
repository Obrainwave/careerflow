# CareerFlow ATS 2.0

# Implementation Execution Plan

## Goal

Transform the current job application tracking feature into a configurable ATS platform with:

* Dynamic hiring pipelines
* Assessments
* Coding challenges
* Proctoring
* Interviews
* Subscription-based features

without breaking existing application workflows.

---

# Phase 1 — Foundation Refactor

## Objective

Convert the current fixed application stages into a dynamic pipeline system.

This phase is the most important.

Do not build exams first.

Do not build proctoring first.

Do not build coding tests first.

Everything depends on the pipeline engine.

---

## Deliverables

### Database

Create:

### pipelines

```text
id
company_id
name
description
is_template
```

---

### pipeline_stages

```text
id
pipeline_id
name
type
position
configuration
```

---

### jobs

Add:

```text
pipeline_id
```

---

### application_stage_progress

```text
id
application_id
stage_id
status
entered_at
completed_at
metadata
```

---

## Backend

Create:

### PipelineService

Responsibilities:

* Create pipeline
* Duplicate template
* Update pipeline
* Validate pipeline

---

### StageTransitionService

Responsibilities:

* Move candidate
* Validate transition
* Track history

---

## Frontend

Create:

### Pipeline Builder

Employer can:

* Add stage
* Remove stage
* Reorder stage
* Configure stage

---

## Success Criteria

Employer can:

* Create job
* Choose pipeline
* Publish job

Candidate automatically enters first stage.

---

# Phase 2 — ATS Workflow Engine

## Objective

Create the engine that controls candidate progression.

---

## Deliverables

### Candidate State Management

Application status becomes:

```text
Current Stage
Current Outcome
Current Progress
```

instead of:

```text
Applied
Interviewed
Rejected
```

---

## Stage Rules

Support:

### Manual

Recruiter decides.

### Automatic

System decides.

### Hybrid

System recommends.
Recruiter can override.

---

## Success Criteria

Candidate can move through any custom pipeline.

---

# Phase 3 — Question Bank System

## Objective

Build assessment content management.

---

## Database

### question_banks

```text
id
company_id
name
is_global
```

---

### questions

```text
id
bank_id
type
question
difficulty
metadata
```

---

### question_answers

Private table.

Never exposed to frontend.

---

## UI

Employer can:

* Create bank
* Create questions
* Edit questions
* Import questions

---

## Success Criteria

Question bank works independently from assessments.

---

# Phase 4 — Quiz Assessment Engine

## Objective

Support objective assessments.

---

## Supported Types

* MCQ
* Multi-select
* True/False
* Essay
* Short answer

---

## Candidate Flow

```text
Start Exam
↓
Answer Questions
↓
Submit
↓
Auto Grade
↓
Result
```

---

## Stage Configuration

Examples:

```json
{
  "passing_score": 70,
  "auto_progress": true
}
```

---

## Success Criteria

Quiz stage can automatically move candidate.

---

# Phase 5 — Coding Assessment Engine

## Objective

Build coding challenge capability.

---

## Candidate Flow

```text
Start Coding Test
↓
Write Code
↓
Run Code
↓
View Output
↓
Submit Solution
↓
Evaluation
```

---

## Architecture

Laravel:

* Orchestrator

Execution Environment:

* Piston
* Docker
* gVisor

---

## Supported Features

### Run Code

Candidate receives:

```text
stdout
stderr
execution time
```

---

### Submit Code

System evaluates:

* visible tests
* hidden tests

---

### Result

```text
Passed
Failed
Score
```

---

## Output Protection

Execution output:

* size limited
* truncated before frontend delivery

---

## Success Criteria

Candidate can solve coding challenge safely.

---

# Phase 6 — Assessment Stage Automation

## Objective

Connect assessments to ATS engine.

---

## Examples

Quiz Score ≥ 70

```text
Move To Next Stage
```

Quiz Score < 70

```text
Reject
```

---

Coding Passed

```text
Move Forward
```

---

Coding Failed

```text
Stay
Retry
Reject
```

based on stage settings.

---

## Success Criteria

Assessments control ATS movement.

---

# Phase 7 — Proctoring System

## Objective

Add monitoring layer.

---

## Modes

### None

### Snapshot

### Video

---

## Candidate Flow

```text
Start Exam
↓
Camera Permission
↓
Monitoring Starts
↓
Exam
↓
Monitoring Ends
```

---

## Evidence Storage

Store:

### Snapshot

```text
image_url
timestamp
```

---

### Video

```text
video_url
duration
```

---

## Events

Store:

* tab switch
* focus loss
* camera disconnect

---

## Recruiter View

Show:

* timeline
* flags
* media evidence

---

## Success Criteria

Recruiter can review proctoring evidence.

---

# Phase 8 — Interview System

## Objective

Manage interview stages.

---

## Features

### Schedule Interview

* date
* time
* interviewer

---

### Meeting Type

* Physical
* Virtual
* External Link

---

### Candidate Notification

Automatically sent.

---

## Success Criteria

Interview workflow fully integrated.

---

# Phase 9 — Collaboration System

## Features

### Notes

Internal only.

### Ratings

Recruiter feedback.

### Mentions

Team collaboration.

---

## Success Criteria

Hiring team collaborates without external tools.

---

# Phase 10 — Subscription Integration

## Objective

Control feature availability.

---

## Example

### Basic

* Standard ATS

---

### Professional

* Quiz Assessment

---

### Business

* Coding Assessment
* Snapshot Proctoring

---

### Enterprise

* Video Proctoring
* Advanced Analytics

---

## Enforcement

### Frontend

Show lock.

### Backend

Validate access.

Never trust frontend.

---

# Phase 11 — Notifications

Events:

* Assessment assigned
* Interview scheduled
* Offer issued
* Candidate rejected

Channels:

* Email
* In-App

---

# Phase 12 — Analytics

Employer Dashboard

Metrics:

* Applicants
* Pass Rate
* Interview Rate
* Time To Hire
* Offer Acceptance Rate

---

# Phase 13 — Audit & Compliance

Track:

* Stage movements
* Assessment submissions
* Interview decisions
* Recruiter actions

Every action must be traceable.

---

# Recommended Development Order

Build in this exact order:

```text
1. Pipeline Engine
2. Workflow Engine
3. Question Banks
4. Quiz Assessments
5. Coding Assessments
6. Assessment Automation
7. Proctoring
8. Interviews
9. Collaboration
10. Subscription Rules
11. Notifications
12. Analytics
13. Audit System
```

If you follow this order, each phase builds on the previous one and you avoid the common mistake of building exams, coding challenges, or proctoring before the underlying workflow engine exists. The pipeline engine is the foundation; everything else plugs into it.
