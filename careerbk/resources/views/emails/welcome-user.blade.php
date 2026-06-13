@extends('layouts.email')

@section('title', 'Welcome to CareerFlow!')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">Welcome to CareerFlow!</h1>
    
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px; line-height: 1.6;">
        We are absolutely thrilled to have you here. Your account has been verified and you are now ready to start exploring the platform.
    </p>

    <div style="text-align: center; margin: 32px 0;">
        <a href="{{ config('app.frontend_url') }}/login" style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 600; padding: 14px 28px; border-radius: 8px; font-size: 16px;">
            Log in to your account
        </a>
    </div>

    <p style="font-size: 16px; color: #475569; margin-bottom: 0;">
        Best regards,<br>
        The CareerFlow Team
    </p>
@endsection
