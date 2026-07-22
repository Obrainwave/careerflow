@extends('layouts.email')

@section('title', 'New Content Submission')

@section('content')
<h1 style="color: #061276; font-size: 24px; margin-bottom: 20px;">New Submission Pending Review</h1>

<p style="font-size: 16px; color: #334155; margin-bottom: 16px;">
    Hello Admin,
</p>

<p style="font-size: 16px; color: #334155; margin-bottom: 16px;">
    A new content submission requires your review.
</p>

<div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; margin-bottom: 20px; border-radius: 4px;">
    <p style="margin: 0 0 8px 0; color: #334155;"><strong>Author:</strong> {{ $submission->author->name }}</p>
    <p style="margin: 0 0 8px 0; color: #334155;"><strong>Title:</strong> {{ $submission->title }}</p>
    <p style="margin: 0; color: #334155;"><strong>Topic:</strong> {{ optional($submission->topic)->title ?? 'N/A' }}</p>
</div>

<div style="text-align: center; margin: 30px 0;">
    <a href="{{ config('services.frontend_url') }}/admin/content-submissions/{{ $submission->id }}" style="background-color: #061276; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
        Review Submission
    </a>
</div>
@endsection
