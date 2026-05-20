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
            ]
        ];

        foreach ($settings as $setting) {
            Setting::updateOrCreate(['key' => $setting['key']], $setting);
        }
    }
}
