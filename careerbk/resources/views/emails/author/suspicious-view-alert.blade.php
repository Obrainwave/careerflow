@extends('layouts.email')

@section('title', 'Suspicious View Activity Alert')

@section('content')
<h1 style="color: #dc2626; font-size: 24px; margin-bottom: 20px;">Suspicious Activity Detected</h1>

<p style="font-size: 16px; color: #334155; margin-bottom: 16px;">
    Hello Admin,
</p>

<p style="font-size: 16px; color: #334155; margin-bottom: 16px;">
    The system has detected potentially fraudulent view activity on an author's blog post. Please review the details below.
</p>

<div style="background-color: #fef2f2; border: 1px solid #fca5a5; padding: 16px; margin-bottom: 20px; border-radius: 4px;">
    <ul style="color: #7f1d1d; margin: 0; padding-left: 20px;">
        @foreach($details as $key => $value)
            <li style="margin-bottom: 8px;"><strong>{{ ucwords(str_replace('_', ' ', $key)) }}:</strong> {{ is_array($value) ? json_encode($value) : $value }}</li>
        @endforeach
    </ul>
</div>

<div style="text-align: center; margin: 30px 0;">
    <a href="{{ config('services.frontend_url') }}/admin" style="background-color: #dc2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
        Go to Admin Dashboard
    </a>
</div>
@endsection
