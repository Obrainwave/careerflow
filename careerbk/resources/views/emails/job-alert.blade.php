<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>New Job Matches for you!</title>
    <style>
        body { font-family: sans-serif; color: #333; line-height: 1.6; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .job-list { list-style: none; padding: 0; }
        .job-item { margin-bottom: 15px; padding-bottom: 15px; border-bottom: 1px solid #eee; }
        .job-title { font-size: 18px; font-weight: bold; color: #2563eb; text-decoration: none; }
        .job-meta { font-size: 14px; color: #666; }
        .footer { margin-top: 30px; font-size: 12px; color: #999; border-top: 1px solid #eee; padding-top: 15px; }
    </style>
</head>
<body>
    <div class="container">
        <h2>Hello!</h2>
        <p>We found some new job matches based on your preferences:</p>
        
        <ul class="job-list">
            @foreach($jobs as $job)
                @php
                    $url = config('app.frontend_url') . "/jobs/" . $job->slug;
                    $companyName = $job->company->name ?? 'N/A';
                @endphp
                <li class="job-item">
                    <a href="{{ $url }}" class="job-title">{{ $job->title }}</a>
                    <div class="job-meta">
                        {{ $companyName }} &bull; {{ $job->location ?? 'Remote' }}
                    </div>
                </li>
            @endforeach
        </ul>
        
        <div class="footer">
            <p><a href="{{ config('app.frontend_url') }}/alerts/manage" style="color: #666;">Manage your alerts</a></p>
        </div>
    </div>
</body>
</html>
