@extends('layouts.email')

@section('title', 'Application Status Update')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">Hello {{ $user_name }},</h1>
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">Your application for <strong>{{ $job_title }}</strong> at <strong>{{ $company_name }}</strong> has an update.</p>
    
    <div style="background-color: #f1f5f9; padding: 24px; border-radius: 12px; margin: 24px 0; border-left: 4px solid #1a45d0;">
        <p style="font-size: 14px; color: #64748b; margin-bottom: 8px; text-transform: uppercase; font-weight: 600;">New Status</p>
        <div style="font-size: 18px; font-weight: 700; color: #0f172a;">
            {{ ucfirst($stage) }}
        </div>
    </div>
    
    <p style="font-size: 16px; color: #475569; margin-bottom: 32px;">You can track your application progress in your dashboard.</p>

    <div style="text-align: center; margin: 32px 0;">
        <a href="{{ $login_url }}" style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 600; padding: 14px 28px; border-radius: 8px; font-size: 16px;">
            Go to Dashboard
        </a>
    </div>
@endsection
