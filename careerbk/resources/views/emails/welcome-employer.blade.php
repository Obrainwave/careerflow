@extends('layouts.email')

@section('title', 'Welcome to ' . config('app.name') . '!')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">Welcome to {{ config('app.name') }}, {{ $company?->name ?? $user->name }}!</h1>
    
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px; line-height: 1.6;">
        We're excited to help {{ $company?->name ?? 'you' }} connect with talented professionals and build your team faster.
    </p>

    <p style="font-size: 16px; color: #475569; margin-bottom: 24px; line-height: 1.6;">
        Your account is now active and ready to use.
    </p>

    <p style="font-size: 16px; font-weight: 600; color: #0f172a; margin-bottom: 16px;">Here's what you can do next:</p>
    <ul style="list-style: none; padding: 0; margin: 0 0 32px 0; font-size: 16px; color: #475569; line-height: 1.8;">
        <li style="margin-bottom: 8px;">✅ Post your first job opening and reach qualified candidates.</li>
        <li style="margin-bottom: 8px;">✅ Manage applications from a centralized dashboard.</li>
        <li style="margin-bottom: 8px;">✅ Discover professionals with the skills your team needs.</li>
        <li style="margin-bottom: 8px;">✅ Build your employer brand and attract top talent.</li>
    </ul>

    <div style="background-color: #f8fafc; border-left: 4px solid #1a45d0; padding: 20px; margin-bottom: 32px; border-radius: 8px;">
        <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 16px;">Get Started in Minutes</h2>
        <ol style="padding-left: 20px; margin: 0; font-size: 16px; color: #475569; line-height: 1.8;">
            <li style="margin-bottom: 8px;">Complete your company profile.</li>
            <li style="margin-bottom: 8px;">Create and publish your first job posting.</li>
            <li style="margin-bottom: 8px;">Review applications as they arrive.</li>
            <li style="margin-bottom: 8px;">Shortlist and connect with promising candidates.</li>
        </ol>
    </div>

    <p style="font-size: 16px; color: #475569; margin-bottom: 24px; line-height: 1.6;">
        Our goal is simple: help you spend less time searching and more time hiring the right people.
    </p>

    <p style="font-size: 16px; color: #475569; margin-bottom: 32px; line-height: 1.6;">
        If you have any questions, our team is here to help.
    </p>

    <div style="text-align: center; margin: 32px 0;">
        <a href="{{ config('app.frontend_url') }}/company" style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 600; padding: 14px 28px; border-radius: 8px; font-size: 16px;">
            Go to Your Dashboard
        </a>
    </div>

    <p style="font-size: 16px; color: #475569; margin-bottom: 0;">
        Thank you for choosing {{ config('app.name') }}.<br><br>
        Best regards,<br>
        The {{ config('app.name') }} Team
    </p>
@endsection
