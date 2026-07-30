@extends('layouts.email')

@section('title', 'Candidate applications received for ' . $company->name . ' — View your report')

@section('content')
    <h1 style="font-size: 24px; font-weight: 800; margin-bottom: 20px; color: #0f172a;">
        Your Candidate Report 📊
    </h1>

    <p style="font-size: 16px; color: #475569; margin-bottom: 24px; line-height: 1.6;">
        Hi {{ $company->contact_person ?? $company->name . ' team' }},
    </p>

    <p style="font-size: 16px; color: #475569; margin-bottom: 32px; line-height: 1.6;">
        We recently listed {{ $company->name }}'s open roles on ZuqoLab CareerFlow and are pleased to let you know that qualified candidates have been applying. Here's a summary of the applications received so far.
    </p>

    <div style="margin-bottom: 40px;">
        @foreach($jobsWithApplicants as $job)
            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 20px;">
                <h2 style="font-size: 18px; font-weight: 700; color: #1a45d0; margin-top: 0; margin-bottom: 8px;">
                    {{ $job->title }}
                </h2>
                <p style="font-size: 14px; font-weight: 600; color: #64748b; margin-top: 0; margin-bottom: 16px;">
                    {{ $job->applications->count() }} applicant(s)
                </p>

                <ul style="list-style: none; padding: 0; margin: 0;">
                    @php $displayedCount = 0; @endphp
                    @foreach($job->applications as $application)
                        @if($displayedCount < 5)
                            <li style="font-size: 15px; color: #334155; margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #e2e8f0;">
                                <strong style="color: #0f172a;">{{ $application->user->name ?? 'Candidate' }}</strong>
                                @if($application->resume && $application->resume->summary)
                                    <span style="color: #64748b;">— {{ Str::limit($application->resume->summary, 50) }}</span>
                                @endif
                            </li>
                            @php $displayedCount++; @endphp
                        @endif
                    @endforeach
                    @if($job->applications->count() > 5)
                        <li style="font-size: 14px; font-weight: 600; color: #1a45d0; padding-top: 4px;">
                            + {{ $job->applications->count() - 5 }} more candidates
                        </li>
                    @endif
                </ul>
            </div>
        @endforeach
    </div>

    <div style="text-align: center; margin-bottom: 40px;">
        <p style="font-size: 16px; font-weight: 600; color: #0f172a; margin-bottom: 20px;">
            To review full candidate profiles, conduct interviews, and manage your hiring pipeline, claim your free employer access below.
        </p>
        <a href="{{ $claimUrl }}" style="display: inline-block; background-color: #1a45d0; color: #ffffff; text-decoration: none; font-weight: 600; padding: 14px 28px; border-radius: 8px; font-size: 16px;">
            Claim Your Employer Access
        </a>
    </div>

    <hr style="border: 0; height: 1px; background: #e2e8f0; margin: 32px 0;">

    <p style="font-size: 12px; color: #94a3b8; line-height: 1.7; text-align: center; margin-bottom: 0;">
        You're receiving this email because {{ $company->name }} has open roles listed on ZuqoLab CareerFlow.<br>
        <a href="{{ $unsubscribeUrl }}" style="color: #64748b; text-decoration: underline;">Unsubscribe from candidate reports</a>
    </p>
@endsection
