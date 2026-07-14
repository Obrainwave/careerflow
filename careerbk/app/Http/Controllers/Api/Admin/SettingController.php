<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $settings = Setting::all()->groupBy('group');
        return response()->json($settings);
    }

    /**
     * Update settings.
     */
    public function update(Request $request)
    {
        $validated = $request->validate([
            'settings' => 'required|array',
            'settings.*.key' => 'required|string',
            'settings.*.value' => 'nullable',
        ]);

        foreach ($validated['settings'] as $item) {
            Setting::where('key', $item['key'])->update(['value' => $item['value']]);
        }

        return response()->json(['message' => 'Settings updated successfully']);
    }

    /**
     * Seed initial settings if needed.
     */
    public function seed()
    {
        $initialSettings = [
            // General
            ['key' => 'site_name', 'value' => 'CareerFlow', 'group' => 'general', 'type' => 'text', 'label' => 'Site Name', 'description' => 'The name of your platform.'],
            ['key' => 'site_description', 'value' => 'Premium Job Board for Modern Professionals', 'group' => 'general', 'type' => 'textarea', 'label' => 'Site Description', 'description' => 'Used for SEO and social sharing.'],
            ['key' => 'admin_email', 'value' => 'admin@careerflow.com', 'group' => 'general', 'type' => 'text', 'label' => 'Admin Email', 'description' => 'Notifications will be sent to this address.'],
            ['key' => 'exchange_rates', 'value' => '{"USD":1.0,"EUR":0.90,"GBP":0.78,"CAD":1.35,"AUD":1.50,"ZAR":18.5,"GHS":14.5,"KES":130.0,"INR":83.5,"BRL":5.40,"CHF":0.90,"SGD":1.35,"MYR":4.70,"AED":3.67,"CNY":7.25,"SAR":3.75,"NGN":1500.0}', 'group' => 'general', 'type' => 'textarea', 'label' => 'Exchange Rates', 'description' => 'Base exchange rate values relative to USD (JSON format). Updated automatically via cron.'],
            
            // Email (Brevo)
            ['key' => 'brevo_sender_name', 'value' => 'CareerFlow', 'group' => 'email', 'type' => 'text', 'label' => 'Sender Name', 'description' => 'Name displayed in outgoing emails.'],
            ['key' => 'brevo_sender_email', 'value' => 'noreply@careerflow.com', 'group' => 'email', 'type' => 'text', 'label' => 'Sender Email', 'description' => 'Email address displayed in outgoing emails.'],
            
            // AI
            ['key' => 'ai_enabled', 'value' => 'true', 'group' => 'ai', 'type' => 'boolean', 'label' => 'Enable AI Features', 'description' => 'Toggle semantic search and automated job matching.'],
            ['key' => 'ai_provider', 'value' => 'gemini', 'group' => 'ai', 'type' => 'text', 'label' => 'AI Provider', 'description' => 'gemini, openai, etc.'],

            // Proctoring
            ['key' => 'snapshot_interval_seconds', 'value' => '30', 'group' => 'proctoring', 'type' => 'text', 'label' => 'Snapshot Interval (seconds)', 'description' => 'How often to capture a webcam snapshot.'],
            ['key' => 'video_chunk_duration_seconds', 'value' => '60', 'group' => 'proctoring', 'type' => 'text', 'label' => 'Video Chunk Duration (seconds)', 'description' => 'Length of each video segment before uploading.'],
            
            // Author
            ['key' => 'author_payout_threshold', 'value' => '100', 'group' => 'author', 'type' => 'number', 'label' => 'Payout Threshold (USD)', 'description' => 'Minimum balance required before payout can be requested.'],
            ['key' => 'author_registration_enabled', 'value' => 'true', 'group' => 'author', 'type' => 'boolean', 'label' => 'Enable Author Registration', 'description' => 'Allow new authors to register on the platform.'],
        ];

        foreach ($initialSettings as $s) {
            Setting::updateOrCreate(['key' => $s['key']], $s);
        }

        return response()->json(['message' => 'Settings seeded successfully']);
    }
}
