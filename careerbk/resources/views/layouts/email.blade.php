<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>@yield('title', config('app.name'))</title>
</head>
<body style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; margin: 0; padding: 0; background-color: #f8fafc; color: #1e293b;">
    <div class="container" style="max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #e2e8f0;">
        <div class="header" style="background-color: #061276; padding: 40px 20px; text-align: center;">
            <a href="{{ config('services.frontend_url') }}" style="text-decoration: none;">
                <img src="{{ asset('logos/whitelogo.png') }}" alt="{{ config('app.name') }}" style="max-height: 40px; border: 0; outline: none;">
            </a>
        </div>
        <div class="content" style="padding: 40px;">
            @yield('content')
            
            <p style="font-size: 16px; color: #475569; margin-bottom: 24px;">Cheers,<br><strong>The {{ config('app.name') }} Team</strong></p>
        </div>
        <div class="footer" style="padding: 24px 40px; background-color: #f8fafc; text-align: center; font-size: 14px; color: #64748b; border-top: 1px solid #e2e8f0;">
            &copy; {{ date('Y') }} {{ config('app.name') }}. All rights reserved.<br>
            Trending Jobs & Remote Opportunities
        </div>
    </div>
</body>
</html>
