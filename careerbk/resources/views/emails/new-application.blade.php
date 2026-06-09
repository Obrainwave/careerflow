@extends('layouts.email')

@section('title', 'New Application Received')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">Hello {{ $employer_name }},</h1>
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">You have received a new application for the position of <strong>{{ $job_title }}</strong>.</p>
    
    <div style="background-color: #f8fafc; padding: 24px; border-radius: 12px; margin: 24px 0; border: 1px solid #e2e8f0;">
        <p style="font-size: 16px; color: #0f172a; margin-bottom: 0;"><strong>Candidate:</strong> {{ $candidate_name }}</p>
    </div>
    
    <p style="font-size: 16px; color: #475569; margin-bottom: 32px;">Manage your pipeline on the CareerFlow Employer Dashboard.</p>

    <div style="text-align: center; margin: 32px 0;">
        <a href="{{ $url }}" style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 600; padding: 14px 28px; border-radius: 8px; font-size: 16px;">
            Review Applicant
        </a>
    </div>
@endsection
