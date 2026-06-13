@extends('layouts.email')

@section('title', 'Upcoming Interview Reminder')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">Hello,</h1>
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">
        This is a friendly reminder for your upcoming interview for the <strong>{{ $interview->application->jobPosting->title ?? 'Role' }}</strong> position in 24 hours.
    </p>

    <div style="background-color: #f1f5f9; padding: 24px; border-radius: 12px; margin: 24px 0; border-left: 4px solid #f59e0b;">
        <p style="font-size: 14px; color: #64748b; margin-bottom: 8px; text-transform: uppercase; font-weight: 600;">Interview Details</p>
        <div style="font-size: 16px; color: #0f172a; margin-bottom: 8px;">
            <strong>Date:</strong> {{ \Carbon\Carbon::parse($interview->scheduled_date)->format('F j, Y') }}<br>
            <strong>Time:</strong> {{ \Carbon\Carbon::parse($interview->scheduled_time)->format('g:i a') }}
        </div>
        <div style="font-size: 16px; color: #0f172a; margin-bottom: 8px;">
            <strong>Duration:</strong> {{ $interview->duration_minutes }} minutes
        </div>
        <div style="font-size: 16px; color: #0f172a; margin-bottom: 8px;">
            <strong>Type:</strong> {{ ucfirst($interview->type) }}
        </div>
        @if($interview->location_details)
        <div style="font-size: 16px; color: #0f172a;">
            <strong>Location/Link:</strong> {{ $interview->location_details }}
        </div>
        @endif
    </div>

    <div style="text-align: center; margin: 32px 0;">
        <a href="{{ url(config('app.frontend_url') . ($roleName === 'candidate' ? '/candidate/applications' : '/interviewer/interviews')) }}" style="display: inline-block; background-color: #f59e0b; color: #ffffff; text-decoration: none; font-weight: 600; padding: 14px 28px; border-radius: 8px; font-size: 16px;">
            View Details
        </a>
    </div>
@endsection
