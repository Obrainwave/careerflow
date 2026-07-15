# CareerFlow Interview Questions Hub

## Developer Implementation Plan

---

# Feature Overview

Create a public SEO-driven Interview Questions Hub that attracts organic traffic and provides interview preparation resources for candidates.

The system allows administrators to create and manage interview question packs from the admin dashboard.

Each pack contains multiple interview questions with:

* Interviewer Question
* Correct / Expected Response
* Explanation

Questions are displayed as expandable accordions on the public page.

---

# Objectives

### Business Objectives

* Increase organic traffic.
* Improve CareerFlow authority in career preparation.
* Increase user engagement.
* Encourage account registrations.
* Create internal linking opportunities to:

  * Jobs
  * Interview Preparation Hub
  * Resume Builder
  * Career Paths
  * Blog

---

# URL Structure

## Interview Packs Listing

```text
/interviews
```

Purpose:

* Public catalog page
* Browse all interview packs
* SEO landing page

Examples:

```text
/interviews
```

Displays cards:

```text
HR Interview Questions

Customer Service Interview Questions

Project Manager Interview Questions

Marketing Interview Questions

Sales Interview Questions

Administrative Assistant Interview Questions
```

---

## Interview Pack Details

```text
/interviews/{slug}
```

Examples:

```text
/interviews/hr-interview-questions

/interviews/customer-service-interview-questions

/interviews/project-manager-interview-questions
```

Displays:

* Pack title
* Description
* Questions accordion
* Related packs
* CTA section

---

# Database Design

---

## Table: interview_packs

```php
id

title
slug

description

meta_title
meta_description

estimated_read_time

views_count

is_published

created_by

created_at
updated_at
```

---

## Table: interview_pack_questions

```php
id

interview_pack_id

question

expected_response

explanation

sort_order

is_active

created_at
updated_at
```

---

# Eloquent Models

## InterviewPack

```php
InterviewPack
```

Relationships:

```php
questions()
```

---

## InterviewPackQuestion

```php
InterviewPackQuestion
```

Relationships:

```php
pack()
```

---

# Admin Dashboard

---

## New Menu

```text
CMS
 └── Interview Packs
```

---

# Interview Pack List

Columns:

```text
Title

Questions Count

Views

Status

Created Date

Actions
```

Actions:

```text
Edit

Manage Questions

Delete
```

---

# Create Interview Pack Form

Fields:

```text
Title

Description

Meta Title

Meta Description

Estimated Read Time

Published
```

Slug generated automatically.

Example:

```text
HR Interview Questions
```

becomes

```text
hr-interview-questions
```

---

# Manage Questions Screen

Accessible from:

```text
Interview Pack
    -> Manage Questions
```

---

## Questions Table

Columns:

```text
Question

Sort Order

Status

Actions
```

---

## Create Question Form

Fields:

```text
Interviewer Question

Correct / Expected Response

Explanation (Using our existing RichEditor - simple version)

Sort Order

Active
```

---

# Public Frontend

---

# Page 1

## Interviews Listing

Route:

```text
/interviews
```

Layout:

```text
Page Heading

Search Bar

Interview Pack Cards Grid

Pagination
```

---

### Card Design

Show:

```text

Title

Question Count

Read Time

Views Count

Short Description

View Questions Button
```

---

# Search

Search by:

```text
Title

Description
```

---

# Page 2

## Interview Pack Details

Route:

```text
/interviews/{slug}
```

---

# Hero Section

Display:

```text
Pack Title

Description

Question Count

Read Time
```

---

# Questions Accordion

Example:

```text
▼ Tell me about yourself
```

Expanded:

```text
Question:
Tell me about yourself

Expected Response:
...

Explanation:
...
```

---

# Related Packs Section

Example:

```text
Customer Service Interview Questions

Sales Interview Questions

Project Manager Interview Questions
```

Maximum:

```text
3-6 packs
```

---

# CTA Section

Placed at bottom.

Example:

```text
Ready for real interview practice?

Take CareerFlow Interview Preparation Assessments

[ Start Practicing ]
```

Links to:

```text
/candidate/interview-prep
```
If user not logged in, redirect to login page.
---

# SEO Requirements

---

## Interviews Page

Meta title:

```text
Interview Questions & Answers | CareerFlow
```

Meta description:

```text
Browse interview questions and expert answers across HR, customer service, sales, marketing, project management, and more.
```

---

## Detail Page

Use database values:

```php
meta_title

meta_description
```

Fallback:

```php
title
description
```

---

# Structured Data

Add FAQ Schema.

Each question becomes:

```json
{
  "@type": "Question",
  "name": "...",
  "acceptedAnswer": {
    "@type": "Answer",
    "text": "..."
  }
}
```

This can help obtain Google rich results.

---

# Views Tracking

Increment views when page loads:

```php
views_count++
```

Use:

```php
increment()
```

Optionally ignore bots.

---

# Caching

Cache:

```php
Interview Packs Listing

Interview Pack Details
```

Cache invalidation:

```text
Create Pack

Update Pack

Delete Pack

Add Question

Update Question

Delete Question
```

---

# Internal Linking Strategy

Every detail page should promote:

```text
Interview Preparation Hub

Resume Builder

Career Paths / Destinations

Job Search
```

Example CTA block:

```text
Prepare for interviews → Practice Assessments

Need a better resume? → Resume Builder

Looking for opportunities? → Browse Jobs
```
