@extends('layouts.email')

@section('title', 'Welcome to ' . config('app.name') . '!')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">Welcome to {{ config('app.name') }}, {{ $user->name }}! 🎉</h1>
    
    <p style="font-size: 16px; color: #475569; margin-bottom: 24px; line-height: 1.6;">
        We are absolutely thrilled to have you here. Your journey to finding the perfect job and accelerating your career starts right now.
    </p>

    <p style="font-size: 16px; color: #475569; margin-bottom: 24px; line-height: 1.6;">
        CareerFlow is designed to help you organize your job search, discover new opportunities, and connect with top employers. Take a moment to complete your profile and explore the platform!
    </p>

    <div style="text-align: center; margin: 32px 0;">
        <a href="{{ config('app.frontend_url') }}/candidate" style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 600; padding: 14px 28px; border-radius: 8px; font-size: 16px;">
            Go to Your Dashboard
        </a>
    </div>

    @if(count($jobs) > 0 || count($blogs) > 0)
        <hr style="border: 0; height: 1px; background: #e2e8f0; margin: 40px 0;">
        
        <p style="font-size: 16px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Here's a quick look at what's new on {{ config('app.name') }}:</p>

        @if(count($jobs) > 0)
            <div style="margin-bottom: 24px;">
                <p style="font-size: 14px; color: #64748b; text-transform: uppercase; font-weight: 700; margin-bottom: 12px; letter-spacing: 0.05em;">Latest Jobs</p>
                <ul style="list-style-type: none; padding: 0; margin: 0;">
                    @foreach($jobs as $job)
                        <li style="margin-bottom: 8px;">
                            <a href="{{ config('app.frontend_url') }}/jobs/{{ $job->slug }}" style="color: #1a45d0; text-decoration: none; font-size: 15px; font-weight: 500;">
                                • {{ $job->title }}
                            </a>
                        </li>
                    @endforeach
                </ul>
            </div>
        @endif

        @if(count($blogs) > 0)
            <div>
                <p style="font-size: 14px; color: #64748b; text-transform: uppercase; font-weight: 700; margin-bottom: 12px; letter-spacing: 0.05em;">Latest Career Tips & Articles</p>
                <ul style="list-style-type: none; padding: 0; margin: 0;">
                    @foreach($blogs as $blog)
                        <li style="margin-bottom: 8px;">
                            <a href="{{ config('app.frontend_url') }}/blog/{{ $blog->slug }}" style="color: #1a45d0; text-decoration: none; font-size: 15px; font-weight: 500;">
                                • {{ $blog->title }}
                            </a>
                        </li>
                    @endforeach
                </ul>
            </div>
        @endif
    @endif
@endsection
