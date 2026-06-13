@extends('layouts.email')

@section('title', 'Welcome to CareerFlow!')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">Welcome to the Team, {{ $user->name }}!</h1>
    
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px; line-height: 1.6;">
        Your company ({{ $company?->name }}) has invited you to join {{ config('app.name')}} as an Interviewer to help evaluate and hire top talent.
    </p>

    <p style="font-size: 16px; color: #475569; margin-bottom: 24px; line-height: 1.6;">
        You can now log in to review the candidates, prepare for upcoming interviews, and share your feedback with your hiring team seamlessly.
    </p>

    <div style="background-color: #f8fafc; border-left: 4px solid #1a45d0; padding: 20px; margin-bottom: 32px; border-radius: 8px;">
        <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 12px;">What to expect:</h2>
        <ul style="padding-left: 20px; margin: 0; font-size: 16px; color: #475569; line-height: 1.6;">
            <li style="margin-bottom: 8px;">You will be notified when candidates are assigned to you.</li>
            <li style="margin-bottom: 8px;">You can access candidate resumes and application details.</li>
            <li style="margin-bottom: 8px;">You can submit interview scores directly on the platform.</li>
        </ul>
    </div>

    <div style="text-align: center; margin: 32px 0;">
        <a href="{{ config('app.frontend_url') }}/interviewer" style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 600; padding: 14px 28px; border-radius: 8px; font-size: 16px;">
            Go to Your Dashboard
        </a>
    </div>

    <p style="font-size: 16px; color: #475569; margin-bottom: 0;">
        Best regards,<br>
        The {{ config('app.name') }} Team
    </p>
@endsection
