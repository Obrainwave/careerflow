@extends('layouts.email')

@section('title', 'New Job Pending Approval')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">New Job Requires Review</h1>
    
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px; line-height: 1.6;">
        A new job posting has been submitted by an employer on a free/basic plan and requires your approval before going live.
    </p>

    <div style="background-color: #f8fafc; border-left: 4px solid #1a45d0; padding: 20px; margin-bottom: 32px; border-radius: 8px;">
        <p style="font-size: 16px; font-weight: 700; color: #0f172a; margin: 0 0 8px 0;">Job Details:</p>
        <ul style="list-style: none; padding: 0; margin: 0; font-size: 15px; color: #475569; line-height: 1.8;">
            <li><strong>Company:</strong> {{ $company->name }}</li>
            <li><strong>Job Title:</strong> {{ $job->title }}</li>
            <li><strong>Location:</strong> {{ ucfirst($job->location) }}</li>
        </ul>
    </div>

    <p style="font-size: 16px; color: #475569; margin-bottom: 24px; line-height: 1.6;">
        Please review the job details to ensure they meet our quality standards.
    </p>

    <div style="text-align: center; margin: 32px 0;">
        <a href="{{ config('app.frontend_url') }}/admin/jobs" style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 600; padding: 14px 28px; border-radius: 8px; font-size: 16px;">
            Review Job in Admin Dashboard
        </a>
    </div>

    <p style="font-size: 16px; color: #475569; margin-bottom: 0;">
        Best regards,<br>
        System Automated Alerts
    </p>
@endsection
