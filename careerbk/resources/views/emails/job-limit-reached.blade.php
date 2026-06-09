@extends('layouts.email')

@section('title', 'Job Limit Reached')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">Hello {{ $employer_name }},</h1>
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">Your job listing for <strong>{{ $job_title }}</strong> has reached the maximum number of applicants allowed by your current subscription plan.</p>
    
    <div style="background-color: #fef2f2; padding: 24px; border-radius: 12px; margin: 24px 0; border-left: 4px solid #dc2626;">
        <p style="font-size: 16px; color: #991b1b; margin-bottom: 0;"><strong>Notice:</strong> The job has been automatically marked as <strong>Closed</strong> and is no longer accepting new candidates.</p>
    </div>
    
    <p style="font-size: 16px; color: #475569; margin-bottom: 32px;">To accept more applicants, please upgrade your subscription plan on the Employer Dashboard.</p>

    <div style="text-align: center; margin: 32px 0;">
        <a href="{{ config('app.frontend_url') }}/company/billing" style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 600; padding: 14px 28px; border-radius: 8px; font-size: 16px;">
            Upgrade Subscription
        </a>
    </div>
@endsection
