@extends('layouts.email')

@section('title', 'Your Author Account is Approved')

@section('content')
<h1 style="color: #061276; font-size: 24px; margin-bottom: 20px;">Welcome to the Author Program!</h1>

<p style="font-size: 16px; color: #334155; margin-bottom: 16px;">
    Hi {{ $author->name }},
</p>

<p style="font-size: 16px; color: #334155; margin-bottom: 16px;">
    We have fantastic news! Your author application has been approved by our editorial team. You can now log into your dashboard, select topics you want to write about, and start submitting your content.
</p>

<div style="text-align: center; margin: 30px 0;">
    <a href="{{ config('services.frontend_url') }}/author" style="background-color: #061276; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
        Go to Dashboard
    </a>
</div>

<p style="font-size: 16px; color: #334155; margin-bottom: 16px;">
    We are excited to read your first submission and see you grow within our community.
</p>
@endsection
