@extends('layouts.email')

@section('title', 'Your Content was Approved!')

@section('content')
<h1 style="color: #16a34a; font-size: 24px; margin-bottom: 20px;">Your Post is Live!</h1>

<p style="font-size: 16px; color: #334155; margin-bottom: 16px;">
    Hi {{ $submission->author->name }},
</p>

<p style="font-size: 16px; color: #334155; margin-bottom: 16px;">
    Congratulations! Your submission titled "<strong>{{ $submission->title }}</strong>" has been approved by our editorial team and is now live on our platform.
</p>

<p style="font-size: 16px; color: #334155; margin-bottom: 16px;">
    Starting immediately, any qualified views your post generates will begin contributing to your wallet balance according to your selected topic's payout rate.
</p>

<div style="text-align: center; margin: 30px 0;">
    <a href="{{ config('services.frontend_url') }}/blog/{{ $blogPost->slug }}" style="background-color: #061276; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
        View Your Live Post
    </a>
</div>

<p style="font-size: 16px; color: #334155; margin-bottom: 16px;">
    Thank you for sharing your expertise with our audience. Keep up the great work!
</p>
@endsection
