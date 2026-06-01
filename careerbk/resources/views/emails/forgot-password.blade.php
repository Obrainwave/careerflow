@extends('layouts.email')

@section('title', 'Reset your Password')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">Hi {{ $user->name }},</h1>
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">We received a request to reset your password for your {{ config('app.name') }} account. Please use the verification code below to proceed with resetting your password:</p>
    
    <div class="otp-container" style="background-color: #f1f5f9; padding: 32px; border-radius: 16px; text-align: center; margin: 32px 0; border: 2px dashed #cbd5e1;">
        <div class="otp-code" style="font-size: 26px; font-weight: 900; letter-spacing: 5px; color: #1a45d0; font-family: 'Courier New', Courier, monospace;">
            {{ $otp }}
        </div>
    </div>
    
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">This code will expire in 60 minutes. If you did not request a password reset, you can safely ignore this email and your password will remain unchanged.</p>
@endsection
