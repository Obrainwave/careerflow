@extends('layouts.email')

@section('title', 'Weekly Career Reads — Latest from the ' . config('app.name') . ' Blog')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 16px; color: #0f172a;">
        This Week's Career Reads 📖
    </h1>

    <p style="font-size: 15px; color: #475569; margin-bottom: 8px; line-height: 1.7;">
        Hi {{ $user->name }},
    </p>

    <p style="font-size: 15px; color: #475569; margin-bottom: 24px; line-height: 1.7;">
        Level up your career knowledge! Here are the latest articles and insights from the {{ config('app.name') }} blog, curated for you this week.
    </p>

    <div style="margin-bottom: 32px;">
        @foreach($posts as $post)
            @php
                $url = config('app.frontend_url') . '/blog/' . $post->slug;
                $excerpt = $post->excerpt ?? '';
                $readingTime = $post->reading_time ?? null;
                $author = $post->author_name ?? (optional($post->author)->name ?? null);
            @endphp
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px 20px; margin-bottom: 14px;">
                <a href="{{ $url }}" style="font-size: 16px; font-weight: 700; color: #1a45d0; text-decoration: none; display: block; margin-bottom: 6px;">
                    {{ $post->title }}
                </a>
                <p style="font-size: 12px; color: #94a3b8; margin: 0 0 8px 0;">
                    @if($author) by {{ $author }} &nbsp;&bull;&nbsp; @endif
                    @if($readingTime) {{ $readingTime }} min read @endif
                </p>
                @if($excerpt)
                    <p style="font-size: 13px; color: #64748b; margin: 0 0 12px 0; line-height: 1.6;">
                        {{ Str::limit($excerpt, 140) }}
                    </p>
                @endif
                <a href="{{ $url }}" style="display: inline-block; font-size: 12px; font-weight: 700; color: #1a45d0; text-decoration: none; border: 1.5px solid #1a45d0; border-radius: 8px; padding: 6px 16px;">
                    Read Article →
                </a>
            </div>
        @endforeach
    </div>

    <div style="text-align: center; margin-bottom: 32px;">
        <a href="{{ config('app.frontend_url') }}/blog"
           style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 700; padding: 14px 32px; border-radius: 10px; font-size: 15px;">
            Visit the Blog
        </a>
    </div>

    <hr style="border: 0; height: 1px; background: #e2e8f0; margin: 32px 0;">

    <p style="font-size: 12px; color: #94a3b8; line-height: 1.7; text-align: center;">
        You're receiving this weekly digest because you have <strong>Weekly Blog Updates</strong> enabled in your settings.<br>
        To stop receiving these emails, visit your
        <a href="{{ $settingsUrl }}" style="color: #64748b;">notification settings</a> and turn off <em>Weekly Blog &amp; Article Updates</em>.
    </p>
@endsection
