<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Application Status Update</title>
    <style>
        body { font-family: 'Inter', sans-serif; line-height: 1.6; color: #334155; }
        .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
        .header { margin-bottom: 30px; }
        .status-badge { display: inline-block; padding: 8px 16px; border-radius: 8px; font-weight: bold; text-transform: uppercase; font-size: 12px; }
        .status-applied { background: #eff6ff; color: #2563eb; }
        .status-shortlisted { background: #faf5ff; color: #9333ea; }
        .status-interview { background: #fffbeb; color: #d97706; }
        .status-offer { background: #ecfdf5; color: #059669; }
        .status-hired { background: #059669; color: #ffffff; }
        .status-rejected { background: #fef2f2; color: #dc2626; }
        .footer { margin-top: 40px; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h2>Hello {{ $user_name }},</h2>
            <p>Your application for <strong>{{ $job_title }}</strong> at <strong>{{ $company_name }}</strong> has an update.</p>
        </div>

        <div style="margin: 30px 0;">
            <p>New Status:</p>
            <div class="status-badge status-{{ $stage }}">
                {{ ucfirst($stage) }}
            </div>
        </div>

        <p>You can track your application progress in your dashboard.</p>

        <a href="{{ $login_url }}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; border-radius: 12px; text-decoration: none; font-weight: bold; margin-top: 20px;">
            Go to Dashboard
        </a>

        <div class="footer">
            <p>Best regards,<br>The CareerFlow Team</p>
        </div>
    </div>
</body>
</html>
