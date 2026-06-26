<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'brevo' => [
        'key' => env('BREVO_API_KEY'),
        'sender_email' => env('BREVO_SENDER_EMAIL'),
        'sender_name' => env('BREVO_SENDER_NAME'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'scraper' => [
        'url' => env('SCRAPER_URL', 'http://scraper:3000'),
        'token' => env('SCRAPER_INTERNAL_TOKEN'),
    ],

    'zuqo' => [
        'key' => env('ZUQO_AI_KEY'),
        'base_url' => env('ZUQO_AI_BASE_URL', 'https://ai.zuqolab.com/api'),
    ],

    'groq' => [
        'key' => env('GROQ_AI_KEY'),
        'base_url' => env('GROQ_AI_BASE_URL', 'https://api.groq.com/openai/v1'),
    ],

    'guardian' => [
        'key' => env('GUARDIAN_API_KEY'),
        'base_url' => env('GUARDIAN_BASE_URL', 'https://content.guardianapis.com'),
    ],

    'browserless' => [
        'url' => env('BROWSERLESS_URL', 'http://browserless:3000'),
    ],

    'frontend_url' => env('FRONTEND_URL', 'http://localhost:3300'),

    'facebook' => [
        'app_id' => env('FACEBOOK_APP_ID'),
        'app_secret' => env('FACEBOOK_APP_SECRET'),
    ],

    'linkedin' => [
        'client_id' => env('LINKEDIN_CLIENT_ID'),
        'client_secret' => env('LINKEDIN_CLIENT_SECRET'),
    ],

    'google_indexing' => [
        'credentials' => env('GOOGLE_INDEXING_CREDENTIALS'),
    ],

    'serpapi' => [
        'key' => env('SERPAPI_KEY'),
    ],

    'indexnow' => [
        'key' => env('INDEXNOW_KEY'),
        // Optional full URL to the key file (e.g. https://www.example.org/yourkey.txt)
        'key_location' => env('INDEXNOW_KEY_LOCATION'),
        'endpoint' => env('INDEXNOW_ENDPOINT', 'https://api.indexnow.org/indexnow'),
    ],

    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect' => env('GOOGLE_REDIRECT_URI', env('FRONTEND_URL', 'http://localhost:3300') . '/social-callback?provider=google'),
    ],

    'github' => [
        'client_id' => env('GITHUB_CLIENT_ID'),
        'client_secret' => env('GITHUB_CLIENT_SECRET'),
        'redirect' => env('GITHUB_REDIRECT_URI', env('FRONTEND_URL', 'http://localhost:3300') . '/social-callback?provider=github'),
    ],

];
