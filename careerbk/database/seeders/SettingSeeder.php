<?php

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $settings = [
            // General
            [
                'key' => 'site_name', 
                'value' => 'CareerFlow', 
                'group' => 'general', 
                'type' => 'text', 
                'label' => 'Site Name', 
                'description' => 'The name of your platform displayed across the site and in emails.'
            ],
            [
                'key' => 'site_description', 
                'value' => 'Premium Job Board for Modern Professionals', 
                'group' => 'general', 
                'type' => 'textarea', 
                'label' => 'Site Description', 
                'description' => 'Global description used for SEO and social sharing metadata.'
            ],
            [
                'key' => 'admin_email', 
                'value' => 'admin@careerflow.com', 
                'group' => 'general', 
                'type' => 'text', 
                'label' => 'Admin Notification Email', 
                'description' => 'Notifications for advert requests and system alerts will be sent here.'
            ],
            [
                'key' => 'frontend_url',
                'value' => 'https://careerflow.com',
                'group' => 'general',
                'type' => 'text',
                'label' => 'Frontend URL',
                'description' => 'Base URL of your frontend application for generating links in emails.'
            ],
            [
                'key' => 'exchange_rates',
                'value' => '{"USD":1.0,"EUR":0.90,"GBP":0.78,"CAD":1.35,"AUD":1.50,"ZAR":18.5,"GHS":14.5,"KES":130.0,"INR":83.5,"BRL":5.40,"CHF":0.90,"SGD":1.35,"MYR":4.70,"AED":3.67,"CNY":7.25,"SAR":3.75,"NGN":1500.0}',
                'group' => 'general',
                'type' => 'textarea',
                'label' => 'Exchange Rates',
                'description' => 'Base exchange rate values relative to USD (JSON format). Updated automatically via cron.'
            ],
            
            // Email (Brevo)
            [
                'key' => 'brevo_sender_name', 
                'value' => 'CareerFlow', 
                'group' => 'email', 
                'type' => 'text', 
                'label' => 'Email Sender Name', 
                'description' => 'The "From" name that recipients see in their inbox.'
            ],
            [
                'key' => 'brevo_sender_email', 
                'value' => 'noreply@careerflow.com', 
                'group' => 'email', 
                'type' => 'text', 
                'label' => 'Email Sender Address', 
                'description' => 'The outgoing email address (must be verified in Brevo).'
            ],
            
            // AI & Search
            [
                'key' => 'ai_enabled', 
                'value' => 'true', 
                'group' => 'ai', 
                'type' => 'boolean', 
                'label' => 'Enable AI Vector Search', 
                'description' => 'Toggle semantic search capabilities powered by pgvector.'
            ],
            [
                'key' => 'ai_provider', 
                'value' => 'gemini', 
                'group' => 'ai', 
                'type' => 'text', 
                'label' => 'Primary AI Provider', 
                'description' => 'The AI service used for generating embeddings (e.g., gemini, openai).'
            ],
            [
                'key' => 'relevance_weight_vector',
                'value' => '0.6',
                'group' => 'ai',
                'type' => 'number',
                'label' => 'Vector Search Weight',
                'description' => 'Influence of semantic matching (0.0 to 1.0) in hybrid search results.'
            ],
            
            // Proctoring
            [
                'key' => 'proctoring_snapshot_interval',
                'value' => '30',
                'group' => 'ats',
                'type' => 'number',
                'label' => 'Snapshot Interval (seconds)',
                'description' => 'Frequency at which webcam snapshots are taken during snapshot proctoring.'
            ],
            [
                'key' => 'proctoring_video_chunk_interval',
                'value' => '10',
                'group' => 'ats',
                'type' => 'number',
                'label' => 'Video Chunk Length (seconds)',
                'description' => 'Length of each video chunk recorded during video proctoring.'
            ],
            [
                'key' => 'interview_reminder_hours_before',
                'value' => '24',
                'group' => 'ats',
                'type' => 'number',
                'label' => 'Interview Reminder Time (Hours)',
                'description' => 'Number of hours before an interview to send reminder emails to candidates and interviewers.'
            ],
            
            // Author
            [
                'key' => 'author_payout_threshold', 
                'value' => '100', 
                'group' => 'author', 
                'type' => 'number', 
                'label' => 'Payout Threshold (USD)', 
                'description' => 'Minimum balance required before payout can be requested.'
            ],
            [
                'key' => 'author_registration_enabled', 
                'value' => 'true', 
                'group' => 'author', 
                'type' => 'boolean', 
                'label' => 'Enable Author Registration', 
                'description' => 'Allow new authors to register on the platform.'
            ]
        ];

        foreach ($settings as $setting) {
            Setting::updateOrCreate(['key' => $setting['key']], $setting);
        }
    }
}
