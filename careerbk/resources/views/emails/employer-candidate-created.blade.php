@extends('layouts.email')

@section('title', 'You have been added to a job pipeline')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">Hello {{ $user->name }},</h1>
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">
        You have been added as a candidate for the <strong>{{ $job->title }}</strong> position at <strong>{{ $company->name }}</strong>.
    </p>
    
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">
        An account has been created for you on CareerFlow to track your application and communicate with the employer.
    </p>

    <div style="background-color: #f1f5f9; padding: 24px; border-radius: 12px; margin: 24px 0; border-left: 4px solid #1a45d0;">
        <p style="font-size: 14px; color: #64748b; margin-bottom: 8px; text-transform: uppercase; font-weight: 600;">Your Login Details</p>
        <div style="font-size: 16px; color: #0f172a; margin-bottom: 8px;">
            <strong>Email:</strong> {{ $user->email }}
        </div>
        <div style="font-size: 16px; color: #0f172a;">
            <strong>Default Password:</strong> {{ $password }}
        </div>
    </div>
    
    <p style="font-size: 16px; font-weight: 700; color: #b91c1c; margin-bottom: 32px;">
        Important: Please log in immediately and change your default password in your profile settings.
    </p>

    <div style="text-align: center; margin: 32px 0;">
        <a href="{{ url(config('app.frontend_url') . '/login') }}" style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 600; padding: 14px 28px; border-radius: 8px; font-size: 16px;">
            Log In Now
        </a>
    </div>
@endsection
