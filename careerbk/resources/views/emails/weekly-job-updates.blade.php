@extends('layouts.email')

@section('title', 'Your Weekly Job Digest — ' . config('app.name'))

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 16px; color: #0f172a;">
        Your Weekly Job Digest 💼
    </h1>

    <p style="font-size: 15px; color: #475569; margin-bottom: 8px; line-height: 1.7;">
        Hi {{ $user->name }},
    </p>

    <p style="font-size: 15px; color: #475569; margin-bottom: 24px; line-height: 1.7;">
        @if($personalized)
            Here are the latest jobs matching your saved alert preferences — hand-picked just for you this week.
        @else
            Here's a fresh look at the latest opportunities posted on {{ config('app.name') }} this week. Don't let the right one slip by!
        @endif
    </p>

    <div style="margin-bottom: 32px;">
        @foreach($jobs as $job)
            @php
                $url = config('app.frontend_url') . '/jobs/' . $job->slug;
                $companyName = $job->company->name ?? 'Unknown Company';
                $location = $job->location ?? 'Remote';
                $type = $job->type ?? '';
            @endphp
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px 20px; margin-bottom: 14px;">
                <a href="{{ $url }}" style="font-size: 16px; font-weight: 700; color: #1a45d0; text-decoration: none; display: block; margin-bottom: 6px;">
                    {{ $job->title }}
                </a>
                <p style="font-size: 13px; color: #64748b; margin: 0 0 10px 0;">
                    🏢 {{ $companyName }} &nbsp;&bull;&nbsp; 📍 {{ $location }}
                    @if($type) &nbsp;&bull;&nbsp; {{ ucfirst($type) }} @endif
                </p>
                <a href="{{ $url }}" style="display: inline-block; font-size: 12px; font-weight: 700; color: #1a45d0; text-decoration: none; border: 1.5px solid #1a45d0; border-radius: 8px; padding: 6px 16px;">
                    View Job →
                </a>
            </div>
        @endforeach
    </div>

    <div style="text-align: center; margin-bottom: 32px;">
        <a href="{{ config('app.frontend_url') }}/jobs"
           style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 700; padding: 14px 32px; border-radius: 10px; font-size: 15px;">
            Browse All Jobs
        </a>
    </div>

    <hr style="border: 0; height: 1px; background: #e2e8f0; margin: 32px 0;">

    <p style="font-size: 12px; color: #94a3b8; line-height: 1.7; text-align: center;">
        You're receiving this weekly digest because you have <strong>Weekly Job Updates</strong> enabled in your settings.<br>
        To stop receiving these emails, visit your
        <a href="{{ $settingsUrl }}" style="color: #64748b;">notification settings</a> and turn off <em>Weekly Job Updates</em>.
    </p>
@endsection
