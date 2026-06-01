@extends('layouts.email')

@section('title', 'New Pending Blog Comment')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">New Pending Blog Comment</h1>
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">A new guest comment has been posted and requires your approval.</p>
    
    <div style="background-color: #f1f5f9; padding: 24px; border-radius: 12px; margin: 32px 0; border: 1px solid #e2e8f0;">
        <p style="margin: 0 0 12px; font-size: 15px; color: #334155;"><strong>Post:</strong> {{ $comment->post->title }}</p>
        <p style="margin: 0 0 12px; font-size: 15px; color: #334155;"><strong>Name:</strong> {{ $comment->name }}</p>
        <p style="margin: 0 0 12px; font-size: 15px; color: #334155;"><strong>Email:</strong> {{ $comment->email }}</p>
        <p style="margin: 0; font-size: 15px; color: #334155;"><strong>Comment:</strong><br/>
        {{ $comment->content }}</p>
    </div>

    <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">Please log in to the admin dashboard to approve or reject this comment.</p>
@endsection
