@extends('layouts.email')

@section('title', $subject)

@section('content')
    {!! $content !!}
    
    <div style="margin-top: 40px; border-top: 1px solid #f1f5f9; padding-top: 20px; font-size: 12px; color: #94a3b8; text-align: center;">
        You are receiving this because you subscribed to updates on {{ config('app.name') }}. 
        <br>
        <a href="{{ $unsubscribe_url }}" style="color: #061276; text-decoration: underline; font-weight: bold;">Unsubscribe</a> from these marketing emails.
    </div>
@endsection
