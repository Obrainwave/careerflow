# CareerFlow ATS 2.0

## Product Requirements & Functional Specification

### Product Name

CareerFlow ATS & Assessment Platform

### Purpose

CareerFlow ATS enables employers to create customizable hiring pipelines, assess candidates through exams and interviews, monitor candidate progress, and make hiring decisions from a unified workflow.

The platform allows employers to define how applicants move through recruitment stages while providing built-in assessment, proctoring, scheduling, evaluation, and collaboration capabilities.

The system must support different subscription plans, allowing features to be enabled or restricted based on the employer's active plan.

---

# 1. Core Objectives

The platform should allow employers to:

* Create jobs
* Define recruitment workflows
* Configure hiring stages
* Evaluate applicants
* Conduct assessments
* Conduct interviews
* Track candidate progression
* Collaborate with hiring teams
* Hire candidates through a structured process

The platform should allow candidates to:

* Apply for jobs
* Complete assessments
* Attend interviews
* Track application progress
* Receive status updates

---

# 2. Recruitment Pipeline System

## Overview

Every job must have an associated recruitment pipeline.

A pipeline defines the stages through which candidates progress.

Instead of a fixed hiring process, employers configure the stages required for each job.

---

## Pipeline Templates

The system should provide predefined templates such as:

### Standard Hiring

```text
Application
↓
HR Review
↓
Interview
↓
Offer
```

### Technical Hiring

```text
Application
↓
Quiz Assessment
↓
Coding Assessment
↓
Technical Interview
↓
Offer
```

### Graduate Program

```text
Application
↓
Aptitude Test
↓
Video Interview (This happens offline for now not on the system)
↓
Final Interview
↓
Offer
```

Employers may modify template stages before publishing.

---

# 3. Job Creation Workflow

When creating a job:

### Step 1

Job Information (Like have currently)

* Title
* Description
* category
* Job Type
* Salary
* Location

### Step 2

Pipeline Selection

* Select template
* Customize stages

### Step 3

Assessment Configuration

Assign assessments to stages.

### Step 4

Interview Configuration

Configure interview stages.

### Step 5

Review & Publish

---

# 4. Stage Builder

Employers can visually manage stages.

Functions:

* Add stage
* Remove stage
* Rename stage
* Reorder stage
* Configure stage rules

---

## Supported Stage Types

### Application Stage

Initial application submission.

### Review Stage

Manual review by recruiters.

### Quiz Assessment Stage

Objective assessment.

### Coding Assessment Stage

Technical coding assessment.

### Assignment Stage

Take-home task.

### Interview Stage

Virtual or physical interview.

### Approval Stage

Internal decision stage.

### Offer Stage

Offer issuance.

### Custom Stage

Employer-defined stage.

---

# 5. Stage Configuration

Each stage should support configurable behavior.

Examples:

### Manual Progression

Candidate moves only when recruiter approves.

### Automatic Progression

Candidate automatically progresses when conditions are met.

### Hybrid Progression

System recommends progression but recruiter can override.

---

## Stage Conditions

Examples:

* Minimum score
* Pass/fail outcome
* Completion status
* Recruiter approval

---

# 6. Candidate Pipeline Tracking

Recruiters should view applicants in Kanban format.

Example:

```text
Applied
Assessment
Interview
Offer
Hired
Rejected
```

Candidates can be moved:

* Automatically
* Manually
* Through drag and drop

All movements must be logged.
Note: The current drag n drop should not be broken

---

# 7. Assessment System

## Assessment Types

### Quiz Assessment

Supports:

* Multiple Choice
* Multiple Select
* True/False
* Short Answer
* Essay

---

### Coding Assessment

Supports:

* Algorithm challenges
* Practical coding tasks
* Language-specific exercises

Supported languages may include:

* PHP
* JavaScript
* TypeScript
* Python
* Java
* C#
* Go
* C++
* Rust

---

# 8. Question Bank

## Global Question Bank

Managed by CareerFlow administrators.

Provides reusable questions.

---

## Company Question Bank

Private to each company.

Companies can:

* Create questions
* Edit questions
* Archive questions
* Categorize questions

Questions are never visible to other companies.

Note: This feature depends on employer subscription plan
---

# 9. Coding Assessment Engine

## Purpose

Evaluate candidate programming ability through executable coding challenges.

---

## Features

* Multiple language support
* Hidden test cases
* Visible test cases
* Automatic grading
* Execution time measurement
* Memory usage measurement

---

## Result Evaluation

Evaluate:

* Correctness
* Performance
* Compilation success
* Runtime success

---

## Candidate Experience

Candidate may:

* Run code during exam (If it is algorithm/coding challenge)
* View execution results
* Submit final solution

After exam expiration:

* Further submissions prohibited

---

# 10. Proctoring System

## Purpose

Reduce assessment fraud.

---

## Proctoring Modes

### Disabled

No monitoring.

### Snapshot Monitoring

Periodic webcam captures.

### Video Monitoring

Continuous video recording.

---

## Subscription-Based Availability

Example:

| Plan         | Proctoring       |
| ------------ | ---------------- |
| Basic        | None             |
| Professional | Snapshot         |
| Business     | Snapshot + Video |
| Enterprise   | Full Access      |

Plans are created by admin dynamically and the plans are feature-driven not hardcoded

---

## Proctoring Events

Capture:

* Webcam snapshots
* Video recordings
* Tab switching
* Window focus changes
* Camera disconnects
* Microphone disconnects

---

## Proctoring Evidence

Evidence is attached to candidate attempts.

Recruiters can review evidence after completion.

---

# 11. Interview System

## Interview Types

### Virtual Interview

Built-in meeting link (This is for the future not now).

### External Meeting

Zoom
Microsoft Teams
Google Meet
etc

### Physical Interview

Location-based interview.

---

## Interview Scheduling

Recruiters can:

* Select date
* Select time
* Select interviewee
* Select interviewers

Candidates receive notifications.

---

# 12. Candidate Timeline

Every action must appear in timeline.

Examples:

```text
Applied
Completed Quiz
Passed Assessment
Scheduled Interview(s)
Interview Completed
Offer Issued
```

Provides complete audit history.

---

# 13. Notifications

Send notifications for (all notifications are configurable in the employers settings page):

* Application received
* Assessment assigned & Assessment deadline
* Assessment completed
* Interview scheduled
* Interview reminder
* Offer issued
* Rejection

Channels:

* Email
* In-app
* SMS & WhatsApp (future)

---

# 14. Team Collaboration

Hiring team members may:

* Leave notes
* Tag colleagues
* Rate candidates
* Share feedback

We sould implement feature for employer to manage interviewers. These interviewers can login to the system, and must only be attached to their employer's account. There should be feature of number of interviewers that can be added on our plans feature.

---

# 15. Reporting & Analytics

Metrics include:

* Applications per job
* Assessment completion rate
* Average assessment score
* Interview conversion rate
* Time-to-hire
* Offer acceptance rate

Plans must have basic & advanced Analytics feature on/off
---

# 16. Subscription & Feature Gating

Features controlled by subscription plans.

Examples:

* Number of active jobs
* Custom pipelines
* No of Interviewers
* Quiz assessments
* Coding/Technical assessments
* Question banks
* Snapshot proctoring
* Video proctoring
* Advanced analytics

Locked features should remain visible with upgrade prompts.

---

# 17. Security Requirements

### Assessments

* Correct answers never sent to frontend
* Hidden test cases never exposed
* Scoring performed server-side

### Coding Assessments

* Code execution isolated from ATS infrastructure
* Execution environments destroyed after use
* Resource limits enforced
* Output limits enforced
* Network access restricted

### Secured Tools
* Docker + gVisor + Piston
* Piston handles the variety of programming languages

### Auditing

All critical actions must be logged.

---

# 18. Future Expansion Readiness

The architecture should support future modules without redesign:

* AI candidate screening
* AI interview evaluation
* AI résumé scoring
* Live collaborative coding interviews
* Assessment marketplace
* Advanced proctoring analytics
* Custom workflow automation

---
