@extends('layouts.email')

@section('title', 'Application Received')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">Hello {{ $candidate_name }},</h1>

    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">This message is to confirm that <strong>{{ $company_name }}</strong> has received your application. We are writing to confirm that we have received your application for <strong>{{ $job_title }}</strong>.</p>

    <div style="background-color: #f1f5f9; padding: 20px; border-radius: 12px; margin: 24px 0; border-left: 4px solid #1a45d0;">
        <p style="font-size: 14px; color: #64748b; margin-bottom: 8px;">Next steps</p>
        <ul style="color: #475569; font-size: 16px; margin: 0 0 0 18px;">
            <li>The hiring team at <strong>{{ $company_name }}</strong> will review your application.</li>
            <li>If your profile matches the role, you may be invited to complete assessments or interviews.</li>
            <li>We will keep you informed of any updates by email and in your CareerFlow dashboard.</li>
        </ul>
    </div>

    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">To view your application or track progress, sign in to your account.</p>

    <div style="text-align: center; margin: 32px 0;">
        <a href="{{ $login_url }}" style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 600; padding: 14px 28px; border-radius: 8px; font-size: 16px;">View your application</a>
    </div>

    <p style="font-size: 14px; color: #64748b; margin-top: 8px;">If you have questions about your application, please submit them via the company's contact form at <a href="https://zuqolab.com/contact" target="_blank" rel="noopener noreferrer">https://zuqolab.com/contact</a>. Replies to this email are not monitored.</p>

    <p style="font-size: 14px; color: #64748b; margin-top: 8px;">This message was sent on behalf of <strong>{{ $company_name }}</strong> by CareerFlow. The mailbox that sent this message is not monitored.</p>

@endsection
