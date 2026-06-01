@extends('layouts.email')

@section('title', 'Your comment is approved')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">Good news, {{ $comment->name }}!</h1>
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">Your recent comment on the post <strong>"{{ $comment->post->title }}"</strong> has been approved by our moderation team and is now live.</p>
    
    <div style="background-color: #f1f5f9; padding: 24px; border-left: 4px solid #10b981; border-radius: 4px; margin: 32px 0;">
        <p style="margin: 0; font-size: 15px; color: #334155; font-style: italic;">"{{ $comment->content }}"</p>
    </div>

    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">Thank you for contributing to the conversation!</p>
@endsection
