@extends('layouts.email')

@section('title', 'Update on Your Content Submission')

@section('content')
<h1 style="color: #dc2626; font-size: 24px; margin-bottom: 20px;">Update on Your Submission</h1>

<p style="font-size: 16px; color: #334155; margin-bottom: 16px;">
    Hi {{ $submission->author->name }},
</p>

<p style="font-size: 16px; color: #334155; margin-bottom: 16px;">
    Our editorial team has reviewed your recent submission titled "<strong>{{ $submission->title }}</strong>". Unfortunately, it cannot be published in its current state.
</p>

@if($submission->rejection_note)
<div style="background-color: #fef2f2; border-left: 4px solid #dc2626; padding: 16px; margin-bottom: 20px; border-radius: 4px;">
    <h3 style="color: #b91c1c; margin-top: 0; font-size: 16px;">Reviewer Notes:</h3>
    <p style="color: #7f1d1d; margin-bottom: 0; white-space: pre-wrap;">{{ $submission->rejection_note }}</p>
</div>
@endif

@if($submission->can_resubmit)
<p style="font-size: 16px; color: #334155; margin-bottom: 16px;">
    The good news is that you can revise your article based on these notes and resubmit it! We encourage you to make the necessary adjustments.
</p>

<div style="text-align: center; margin: 30px 0;">
    <a href="{{ config('services.frontend_url') }}/author/submissions/{{ $submission->id }}" style="background-color: #061276; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
        View & Edit Submission
    </a>
</div>
@else
<p style="font-size: 16px; color: #334155; margin-bottom: 16px;">
    This submission has been marked as final and cannot be resubmitted. We appreciate your effort and encourage you to continue submitting new topics.
</p>
@endif

<p style="font-size: 16px; color: #334155; margin-bottom: 16px;">
    Thank you for your understanding.
</p>
@endsection
