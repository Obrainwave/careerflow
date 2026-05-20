@extends('layouts.email')

@section('title', 'New Advertisement Inquiry')

@section('content')
    <div style="margin-bottom: 32px;">
        <h2 style="font-size: 24px; font-weight: 800; color: #0f172a; margin: 0; letter-spacing: -0.025em;">New Advertisement Inquiry</h2>
        <p style="font-size: 14px; color: #64748b; margin: 8px 0 0 0;">A new potential partner has reached out via the CareerFlow platform.</p>
    </div>
    
    <div style="background: #f8fafc; border-radius: 16px; padding: 24px; margin-bottom: 32px; border: 1px solid #e2e8f0;">
        <table style="width: 100%; border-collapse: collapse;">
            <tr>
                <td style="padding-bottom: 12px; font-size: 12px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; width: 100px;">Partner</td>
                <td style="padding-bottom: 12px; font-size: 15px; font-weight: 600; color: #0f172a;">{{ $advertRequest->name }}</td>
            </tr>
            <tr>
                <td style="padding-bottom: 12px; font-size: 12px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em;">Company</td>
                <td style="padding-bottom: 12px; font-size: 15px; font-weight: 600; color: #0f172a;">{{ $advertRequest->company_name ?? 'Not Specified' }}</td>
            </tr>
            <tr>
                <td style="padding-bottom: 12px; font-size: 12px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em;">Email</td>
                <td style="padding-bottom: 12px; font-size: 15px; font-weight: 600; color: #2563eb;">{{ $advertRequest->email }}</td>
            </tr>
            <tr>
                <td style="padding-bottom: 0; font-size: 12px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em;">Phone</td>
                <td style="padding-bottom: 0; font-size: 15px; font-weight: 600; color: #0f172a;">{{ $advertRequest->phone_number ?? 'Not Provided' }}</td>
            </tr>
        </table>
    </div>
    
    <div style="margin-bottom: 40px;">
        <p style="font-size: 12px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 12px 0;">Inquiry Message</p>
        <div style="font-size: 15px; line-height: 1.6; color: #334155; white-space: pre-wrap; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px;">{{ $advertRequest->message }}</div>
    </div>
    
    <div style="padding-bottom: 40px; text-align: center;">
        <a href="{{ $frontendUrl }}/admin/advert-requests" 
           style="display: inline-block; background: #2563eb; color: #ffffff; font-weight: 700; font-size: 14px; text-decoration: none; padding: 14px 32px; border-radius: 12px; box-shadow: 0 10px 15px -3px rgba(37, 99, 235, 0.2);">
           Open Admin Dashboard
        </a>
    </div>
@endsection
