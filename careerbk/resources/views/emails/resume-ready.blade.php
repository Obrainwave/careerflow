@extends('layouts.email')

@section('title', 'Your Resume is Ready')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">Hi {{ $user_name }},</h1>
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">Great news! Your professional resume is ready and waiting for you.</p>
    
    <div style="text-align: center; margin: 32px 0;">
        <a href="{{ $download_url }}" style="display: inline-block; background-color: #1a45d0; color: #ffffff; padding: 16px 32px; border-radius: 12px; font-weight: 800; text-decoration: none; font-size: 16px; box-shadow: 0 4px 6px rgba(26, 69, 208, 0.2);">Download Resume PDF</a>
    </div>
    
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">If the button above doesn't work, you can copy and paste this link into your browser:</p>
    <p style="font-size: 14px; color: #1a45d0; margin-bottom: 24px; word-break: break-all;">{{ $download_url }}</p>
    
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">Good luck with your job search! We're rooting for you.</p>
@endsection
