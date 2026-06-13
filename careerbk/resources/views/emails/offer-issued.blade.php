@extends('layouts.email')

@section('title', 'You Have an Offer!')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">Hello {{ $candidate_name }},</h1>
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">Congratulations! <strong>{{ $company_name }}</strong> has issued an official offer letter for the position of <strong>{{ $job_title }}</strong>.</p>
    
    <div style="background-color: #f8fafc; padding: 24px; border-radius: 12px; margin: 24px 0; border: 1px solid #e2e8f0;">
        <p style="font-size: 16px; color: #0f172a; margin-bottom: 0;">Please review the offer details and respond as soon as possible.</p>
    </div>
    
    <div style="text-align: center; margin: 32px 0;">
        <a href="{{ $url }}" style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 600; padding: 14px 28px; border-radius: 8px; font-size: 16px;">
            View Offer Letter
        </a>
    </div>
@endsection
