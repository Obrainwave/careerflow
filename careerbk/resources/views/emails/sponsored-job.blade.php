<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Sponsored Match: {{ $job->title }}</title>
</head>
<body>
    <div style="font-family: sans-serif; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #f1f5f9; border-radius: 12px;">
        <h3 style="color: #0f172a;">Hello {{ $candidate->name }},</h3>
        <p>A premier employer has just sponsored a high-priority job matching your profile preferences!</p>
        
        <div style="background-color: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0 0 8px 0;"><strong>Job Title:</strong> <span style="color: #0f172a; font-weight: bold;">{{ $job->title }}</span></p>
            <p style="margin: 0 0 8px 0;"><strong>Company:</strong> {{ $job->company->name ?? 'N/A' }}</p>
            <p style="margin: 0;"><strong>Location:</strong> {{ $job->location ?? 'Remote' }}</p>
        </div>
        
        <p style="margin-bottom: 25px;">Click the secure button below to view full details and apply before the listing closes:</p>
        
        @php
            $jobUrl = config('app.frontend_url') . '/jobs/' . $job->slug;
        @endphp
        <a href="{{ $jobUrl }}" style="display: inline-block; padding: 12px 24px; background-color: #2563eb; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 14px;">View &amp; Apply Now</a>
        
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
        
        <p style="font-size: 11px; color: #94a3b8; line-height: 1.5;">
            You received this sponsored job alert based on your active notification preferences. 
            You can manage or disable these emails anytime inside your Candidate Dashboard Settings.
        </p>
    </div>
</body>
</html>
