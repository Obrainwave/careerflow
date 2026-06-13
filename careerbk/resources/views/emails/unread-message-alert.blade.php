@extends('layouts.email')

@section('title', 'You have unread messages')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 8px; color: #0f172a;">
        Hey {{ $user->name }}, you have unread messages!
    </h1>
    <p style="font-size: 16px; color: #475569; margin-bottom: 32px;">
        You have <strong>{{ collect($threads)->sum('unread_count') }}</strong> unread
        {{ collect($threads)->sum('unread_count') === 1 ? 'message' : 'messages' }}
        waiting for you across {{ count($threads) }} conversation{{ count($threads) !== 1 ? 's' : '' }}.
    </p>

    {{-- Thread cards --}}
    @foreach($threads as $thread)
    <div style="background-color: #f1f5f9; border-radius: 12px; padding: 20px 24px; margin-bottom: 16px; border-left: 4px solid #2563eb;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
            <div>
                <p style="font-size: 15px; font-weight: 700; color: #0f172a; margin: 0 0 4px;">
                    {{ $thread['sender_name'] }}
                </p>
                <p style="font-size: 13px; color: #64748b; margin: 0;">
                    Re: <em>{{ $thread['job_title'] }}</em>
                </p>
            </div>
            <span style="background-color: #2563eb; color: #ffffff; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; white-space: nowrap; margin-left: 12px;">
                {{ $thread['unread_count'] }} new
            </span>
        </div>

        <div style="margin-top: 16px;">
            <a href="{{ $thread['chat_url'] }}"
               style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; font-weight: 600; padding: 10px 20px; border-radius: 8px; font-size: 14px;">
                View Message
            </a>
        </div>
    </div>
    @endforeach

    <p style="font-size: 14px; color: #94a3b8; margin-top: 24px; margin-bottom: 0;">
        Messages go unnoticed — don't keep them waiting. Timely replies improve your chances of success on the platform.
    </p>
@endsection
