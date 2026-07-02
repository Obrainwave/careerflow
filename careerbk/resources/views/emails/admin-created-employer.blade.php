@extends('layouts.email')

@section('title', 'Welcome to ' . config('app.name') . '!')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">Welcome to {{ config('app.name') }}, {{ $companyName ?? $user->name }}!</h1>
    
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px; line-height: 1.6;">
        Your employer account has been officially created and verified by our administrative team. We're excited to help you connect with talented professionals and build your team faster.
    </p>

    <div style="background-color: #f8fafc; border-left: 4px solid #1a45d0; padding: 20px; margin-bottom: 32px; border-radius: 8px;">
        <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 16px;">Your Login Credentials</h2>
        <p style="font-size: 16px; color: #475569; margin: 0 0 10px 0; line-height: 1.6;">
            <strong>Email:</strong> {{ $user->email }}
        </p>
        <p style="font-size: 16px; color: #475569; margin: 0; line-height: 1.6;">
            <strong>Temporary Password:</strong> <code style="background-color: #e2e8f0; padding: 2px 6px; border-radius: 4px; font-weight: bold;">{{ $tempPassword }}</code>
        </p>
    </div>

    <p style="font-size: 16px; font-weight: 600; color: #dc2626; margin-bottom: 24px;">
        Important: Please log in and change your password immediately to secure your account.
    </p>

    <p style="font-size: 16px; font-weight: 600; color: #0f172a; margin-bottom: 16px;">Here's what you can do next:</p>
    <ul style="list-style: none; padding: 0; margin: 0 0 32px 0; font-size: 16px; color: #475569; line-height: 1.8;">
        <li style="margin-bottom: 8px;">✅ Secure your account by updating your password.</li>
        <li style="margin-bottom: 8px;">✅ Post your first job opening and reach qualified candidates.</li>
        <li style="margin-bottom: 8px;">✅ Manage applications from a centralized dashboard.</li>
        <li style="margin-bottom: 8px;">✅ Discover professionals with the skills your team needs.</li>
    </ul>

    <div style="text-align: center; margin: 32px 0;">
        <a href="{{ config('app.frontend_url') }}/auth/login" style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 600; padding: 14px 28px; border-radius: 8px; font-size: 16px;">
            Log in to Your Dashboard
        </a>
    </div>

    <p style="font-size: 16px; color: #475569; margin-bottom: 0;">
        Thank you for choosing {{ config('app.name') }}.<br><br>
        Best regards,<br>
        The {{ config('app.name') }} Team
    </p>
@endsection
