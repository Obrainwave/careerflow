@extends('layouts.email')

@section('title', 'New Job Posting!')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 16px; color: #0f172a;">
        New Opportunity at {{ $job->company->name ?? 'a company you follow' }}! 🚀
    </h1>

    <p style="font-size: 15px; color: #475569; margin-bottom: 8px; line-height: 1.7;">
        Hello {{ $user->name }},
    </p>

    <p style="font-size: 15px; color: #475569; margin-bottom: 24px; line-height: 1.7;">
        <strong>{{ $job->company->name ?? 'A company you follow' }}</strong> just posted a brand new job opening: <strong>{{ $job->title }}</strong>. As one of their followers, you are among the first to be alerted!
    </p>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 32px;">
        <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 8px 0;">
            {{ $job->title }}
        </h2>
        <p style="font-size: 13px; color: #64748b; margin: 0 0 16px 0;">
            🏢 {{ $job->company->name ?? 'Company' }} &nbsp;&bull;&nbsp; 📍 {{ $job->location ?? 'Remote' }}
            @if($job->type) &nbsp;&bull;&nbsp; {{ ucfirst($job->type) }} @endif
        </p>

        @php
            $jobUrl = config('app.frontend_url') . '/jobs/' . $job->slug;
        @endphp

        <a href="{{ $jobUrl }}" style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 700; padding: 12px 24px; border-radius: 8px; font-size: 14px;">
            View & Apply Now →
        </a>
    </div>

    <hr style="border: 0; height: 1px; background: #e2e8f0; margin: 32px 0;">

    @php
        $companySlug = $job->company->slug ?? '';
        $unfollowUrl = config('app.frontend_url') . '/companies/' . $companySlug;
    @endphp

    <p style="font-size: 12px; color: #94a3b8; line-height: 1.7; text-align: center;">
        You received this email because you followed <strong>{{ $job->company->name ?? 'this company' }}</strong> on CareerFlow.<br>
        To unfollow this company and stop receiving job alerts, visit their <a href="{{ $unfollowUrl }}" style="color: #64748b; text-decoration: underline;">public profile page</a>.
    </p>
@endsection
