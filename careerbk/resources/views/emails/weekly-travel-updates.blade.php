@extends('layouts.email')

@section('title', "This Week's Career Path & Travel Destinations — " . config('app.name'))

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 16px; color: #0f172a;">
        Career Path & Travel Updates ✈️
    </h1>

    <p style="font-size: 15px; color: #475569; margin-bottom: 8px; line-height: 1.7;">
        Hi {{ $user->name }},
    </p>

    <p style="font-size: 15px; color: #475569; margin-bottom: 24px; line-height: 1.7;">
        Planning your next career move or remote work destination? Here's what's new on our Travel & Career Path guide this week.
    </p>

    <div style="margin-bottom: 32px;">
        @foreach($destinations as $destination)
            @php
                $url = config('app.frontend_url') . '/travel/' . $destination->slug;
                $country = $destination->country ?? '';
                $excerpt = $destination->excerpt ?? '';
            @endphp
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px 20px; margin-bottom: 14px; display: flex; gap: 16px;">
                @if($destination->thumbnail)
                    <div style="flex-shrink: 0;">
                        <img src="{{ asset($destination->thumbnail) }}"
                             alt="{{ $destination->name }}"
                             style="width: 72px; height: 72px; border-radius: 10px; object-fit: cover;"
                             onerror="this.style.display='none'">
                    </div>
                @endif
                <div>
                    <a href="{{ $url }}" style="font-size: 16px; font-weight: 700; color: #1a45d0; text-decoration: none; display: block; margin-bottom: 4px;">
                        {{ $destination->name }}
                        @if($country) <span style="font-weight: 500; color: #64748b;">— {{ $country }}</span>@endif
                    </a>
                    @if($excerpt)
                        <p style="font-size: 13px; color: #64748b; margin: 0 0 10px 0; line-height: 1.6;">{{ Str::limit($excerpt, 120) }}</p>
                    @endif
                    <a href="{{ $url }}" style="display: inline-block; font-size: 12px; font-weight: 700; color: #1a45d0; text-decoration: none; border: 1.5px solid #1a45d0; border-radius: 8px; padding: 6px 16px;">
                        Explore Destination →
                    </a>
                </div>
            </div>
        @endforeach
    </div>

    <div style="text-align: center; margin-bottom: 32px;">
        <a href="{{ config('app.frontend_url') }}/travel"
           style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 700; padding: 14px 32px; border-radius: 10px; font-size: 15px;">
            Explore All Destinations
        </a>
    </div>

    <hr style="border: 0; height: 1px; background: #e2e8f0; margin: 32px 0;">

    <p style="font-size: 12px; color: #94a3b8; line-height: 1.7; text-align: center;">
        You're receiving this because you have <strong>Weekly Career Path &amp; Travel Updates</strong> enabled in your settings.<br>
        To stop receiving these emails, visit your
        <a href="{{ $settingsUrl }}" style="color: #64748b;">notification settings</a> and turn off <em>Weekly Travel Updates</em>.
    </p>
@endsection
