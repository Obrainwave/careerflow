@extends('layouts.email')

@section('title', 'Assessment Assigned')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">Hello {{ $candidate_name }},</h1>
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">You have been assigned a new assessment for your application to <strong>{{ $job_title }}</strong> at <strong>{{ $company_name }}</strong>.</p>
    
    <div style="background-color: #f8fafc; padding: 24px; border-radius: 12px; margin: 24px 0; border: 1px solid #e2e8f0;">
        <h3 style="font-size: 18px; margin-top: 0; color: #0f172a; margin-bottom: 8px;">{{ $assessment_title }}</h3>
        <p style="font-size: 14px; color: #64748b; margin-bottom: 0;">Please log in to your dashboard to complete the assessment.</p>
    </div>
    
    <div style="text-align: center; margin: 32px 0;">
        <a href="{{ $assessment_url }}" style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 600; padding: 14px 28px; border-radius: 8px; font-size: 16px;">
            Take Assessment
        </a>
    </div>
@endsection
