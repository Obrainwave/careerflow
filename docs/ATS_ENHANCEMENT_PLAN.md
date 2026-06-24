CareerFlow ATS Candidate Scoring Enhancement
Version 1.0
Objective

Introduce a two-layer candidate scoring system that allows employers to automatically rank applicants while maintaining low operational costs and a premium ATS experience.

The system must support:

Keyword-based scoring (all plans)
AI-based scoring (premium plans only)
Credit usage control
Background processing
Persistent score storage
Resume ranking and recommendations
Feature Overview

When creating or editing a job posting, employers can choose how applicants are evaluated.

Candidate Screening Settings
Candidate Screening

☑ Enable Keyword Matching
Automatically rank candidates based on skills,
experience, and job requirement matching.

☐ Enable AI Candidate Scoring
Use AI to analyze resumes and cover letters
and generate candidate recommendations.

Available on Professional and Enterprise plans.
Plan Restrictions
Free Plan
Keyword Matching: Yes
AI Scoring: No
Professional Plan
Keyword Matching: Yes
AI Scoring: Yes
Monthly Credits: 500
Enterprise Plan
Keyword Matching: Yes
AI Scoring: Yes
Custom Credit Allocation
Database Changes
jobs table
ai_scoring_enabled boolean default false
keyword_scoring_enabled boolean default true
job_applications table
keyword_score integer nullable

ai_score integer nullable

ai_recommendation varchar nullable

ai_summary text nullable

ai_strengths json nullable

ai_concerns json nullable

ai_scored_at timestamp nullable

ai_status enum(
    'pending',
    'processing',
    'completed',
    'failed'
)
feature_usages table
ai_credits_limit integer

ai_credits_used integer
Job Creation Workflow
Employer Creates Job

System displays:

Enable Keyword Matching
Enable AI Candidate Scoring
Validation

If employer enables AI scoring by checking the checkbox:

If employer plan does not support AI scoring:
Show existing upgrade modal.
We also must check through the backend middleware

Job cannot save with AI enabled unless plan permits.

Candidate Application Workflow

Step 1
Candidate submits:

Resume
Cover Letter (Currently, there is a bug that employer cannot see cover letter for job application)

Step 2
Application stored.
No AI call yet.

Step 3
Run Keyword Scoring immediately if employer did not uncheck it.

Generate:
Keyword Score: 0-100
Store result.

Example:
keyword_score = 82
This happens synchronously or via a fast queue.

Step 4
Check eligibility.
if (
    $job->ai_scoring_enabled
    &&
    $company->hasAvailableCredits()
)
{
    dispatch(
        ProcessApplicationAiScore::class
    );
}
AI Processing Workflow
Runs completely in background.
Employer never waits.

Queue Job
ProcessApplicationAiScore
Before Processing

Validate:
Application not already scored
Job AI enabled
Credits available

Mark Status
ai_status = processing
Send To AI

Input:
Job Description
Resume Content
Cover Letter

Prompt returns JSON only.
Expected Response
{
  "score": 92,
  "recommendation": "Strong Match",
  "strengths": [
    "Laravel",
    "AWS",
    "Remote Experience"
  ],
  "concerns": [
    "No Kubernetes experience"
  ],
  "summary": "Excellent alignment with role requirements."
}
Save Result
ai_score
ai_recommendation
ai_summary
ai_strengths
ai_concerns
ai_scored_at

Deduct Credit
company.ai_credits_used += 1
Only after successful completion.
Never deduct for failures.
We should create company_credits table to keep track of credits.
This table will have following columns:
company_id
company_subscription_id
credit_type (ai_ats_scoring, others, we will be adding more as it comes up. We should make it open not enum)
credit_limit
credit_used
created_at
updated_at

We should also store every AI credit usage in a table called company_ai_credits_history.
This table will have following columns:
company_id
company_subscription_id
ai_credits_used
created_at
updated_at

Applicant Ranking Logic

If AI exists:
Order by ai_score desc

If keyword_score exists:
Order by keyword_score desc

Otherwise:
Order by created_at desc

Employer Applicant View updated
Card should have appropriately
Name          Keyword    AI Score

John Doe      82         94

Sarah Smith   75         88

Mark Jones    61         72

Candidate Details
AI Assessment
Score: 94

Recommendation:
Strong Match

Strengths:
✓ Laravel
✓ AWS
✓ Remote Teams

Concerns:
• Limited Kubernetes experience

Summary:
Excellent alignment with job requirements.

Cost Optimization Rules

Rule 1
Never rescore completed applications.
if ($application->ai_scored_at)
{
    return;
}

Rule 2
Only score new applications.

Rule 3
Only deduct credits after success.

Rule 4
Store every AI result permanently.

Rule 5
Do not rescore when employer revisits applicants.

Dashboard Metrics Card
Employers should see:
AI Credits
237 / 500 Used
263 Remaining