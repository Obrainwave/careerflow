<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\PricingPlan;
use App\Models\JobPromotionPackage;
use App\Models\AdvertSlot;

class CommercialSuiteSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Truncate existing plans first
        \Illuminate\Support\Facades\Schema::disableForeignKeyConstraints();
        \App\Models\PlanFeature::truncate();
        PricingPlan::truncate();
        \Illuminate\Support\Facades\Schema::enableForeignKeyConstraints();

        $plansData = [
            [
                'name' => 'Free',
                'data' => [
                    'price' => 0,
                    'currency' => 'NGN',
                    'type' => 'subscription',
                    'plan_type' => 'subscription',
                    'is_default' => true,
                    'sort_order' => 1,
                    'price_ngn' => 0,
                    'price_usd' => 0,
                    'duration_days' => 365,
                    'description' => 'Perfect for small businesses starting out.',
                    'is_active' => true,
                ],
                'features' => [
                    'max_job_posts' => 3,
                    'max_applicants_per_job' => 20,
                    'technical_tests' => false,
                    'job_analytics' => false,
                    'priority_support' => false,
                    'instant_job_posting' => false,
                    'tab_monitoring' => false,
                    'snapshot_proctoring' => false,
                    'video_proctoring' => false,
                    'question_bank' => false,
                    'max_question_bank' => 0,
                    'interviewer_limit' => 0,
                    'offer_letters' => false,
                    'keyword_matching' => true,
                    'ai_scoring' => false,
                    'monthly_ai_credits' => 0,
                ]
            ],
            [
                'name' => 'Pro',
                'data' => [
                    'price' => 15000,
                    'currency' => 'NGN',
                    'type' => 'subscription',
                    'plan_type' => 'subscription',
                    'is_default' => false,
                    'sort_order' => 2,
                    'price_ngn' => 15000,
                    'price_usd' => 20,
                    'duration_days' => 30,
                    'description' => 'Designed for scaling companies and light hiring.',
                    'is_active' => true,
                ],
                'features' => [
                    'max_job_posts' => 20,
                    'max_applicants_per_job' => 50,
                    'technical_tests' => true,
                    'job_analytics' => true,
                    'priority_support' => false,
                    'instant_job_posting' => false,
                    'tab_monitoring' => true,
                    'snapshot_proctoring' => false,
                    'video_proctoring' => false,
                    'question_bank' => true,
                    'max_question_bank' => 500,
                    'interviewer_limit' => 5,
                    'offer_letters' => true,
                    'keyword_matching' => true,
                    'ai_scoring' => true,
                    'monthly_ai_credits' => 200,
                ]
            ],
            [
                'name' => 'Enterprise',
                'data' => [
                    'price' => 45000,
                    'currency' => 'NGN',
                    'type' => 'subscription',
                    'plan_type' => 'subscription',
                    'is_default' => false,
                    'sort_order' => 3,
                    'price_ngn' => 45000,
                    'price_usd' => 60,
                    'duration_days' => 30,
                    'description' => 'Unlimited limits and dedicated developer support.',
                    'is_active' => true,
                ],
                'features' => [
                    'max_job_posts' => 500,
                    'max_applicants_per_job' => 1000,
                    'technical_tests' => true,
                    'job_analytics' => true,
                    'priority_support' => true,
                    'instant_job_posting' => true,
                    'tab_monitoring' => true,
                    'snapshot_proctoring' => true,
                    'video_proctoring' => true,
                    'question_bank' => true,
                    'max_question_bank' => 2000,
                    'interviewer_limit' => 50,
                    'offer_letters' => true,
                    'keyword_matching' => true,
                    'ai_scoring' => true,
                    'monthly_ai_credits' => 1000,
                ]
            ]
        ];

        // 1. Subscription Plans
        foreach ($plansData as $planInfo) {
            $plan = PricingPlan::updateOrCreate(
                ['name' => $planInfo['name']],
                $planInfo['data']
            );

            foreach ($planInfo['features'] as $key => $value) {
                $valueStr = is_bool($value) ? ($value ? 'true' : 'false') : (string) $value;
                \App\Models\PlanFeature::updateOrCreate(
                    ['pricing_plan_id' => $plan->id, 'key' => $key],
                    ['value' => $valueStr]
                );
            }
        }

        // 2. Job Promotion Packages
        JobPromotionPackage::updateOrCreate(
            ['name' => 'Homepage Highlight Boost'],
            [
                'price_ngn_per_day' => 2500,
                'price_usd_per_day' => 3.50,
                'description' => 'Puts your job posting directly in the highlighted section of our homepage.',
                'features' => [
                    'email_blast_to_candidates' => false,
                    'homepage_featured' => true,
                    'advert_slot_placement' => false,
                ],
                'sort_order' => 1,
                'is_active' => true,
            ]
        );

        JobPromotionPackage::updateOrCreate(
            ['name' => 'Super Candidate Blast'],
            [
                'price_ngn_per_day' => 6000,
                'price_usd_per_day' => 8.00,
                'description' => 'Highlights on homepage and triggers automated high-relevancy database candidate emails.',
                'features' => [
                    'email_blast_to_candidates' => true,
                    'homepage_featured' => true,
                    'advert_slot_placement' => false,
                ],
                'sort_order' => 2,
                'is_active' => true,
            ]
        );

        JobPromotionPackage::updateOrCreate(
            ['name' => 'Omnipresent Campaign'],
            [
                'price_ngn_per_day' => 12500,
                'price_usd_per_day' => 16.00,
                'description' => 'Features on homepage, emails candidates, and renders inside vacant sidebar ad banners.',
                'features' => [
                    'email_blast_to_candidates' => true,
                    'homepage_featured' => true,
                    'advert_slot_placement' => true,
                ],
                'sort_order' => 3,
                'is_active' => true,
            ]
        );

        // 3. Advert Slots — placement identifiers must match what the frontend queries
        AdvertSlot::updateOrCreate(
            ['slug' => 'homepage-top-leaderboard'],
            [
                'name' => 'Homepage Top Leaderboard',
                'placement' => 'homepage_banner',
                'dimensions' => '728x90',
                'price_ngn_per_day' => 15000,
                'price_usd_per_day' => 20,
                'description' => 'Renders at the top of the job search board. Maximum visual impact.',
                'is_active' => true,
                'is_vacant' => true,
            ]
        );

        // Right sidebar banner — placement must be 'right_sidebar_top' to match LiveAdvertBanner
        AdvertSlot::updateOrCreate(
            ['slug' => 'sidebar-premium-banner'],
            [
                'name' => 'Sidebar Premium Banner',
                'placement' => 'right_sidebar_top',
                'dimensions' => '300x250',
                'price_ngn_per_day' => 8000,
                'price_usd_per_day' => 10,
                'description' => 'Renders on the right sidebar of job listing pages. High-intent audience.',
                'is_active' => true,
                'is_vacant' => true,
            ]
        );

        // In-feed banner — shows between job listings in the feed
        AdvertSlot::updateOrCreate(
            ['slug' => 'infeed-job-listing-banner'],
            [
                'name' => 'In-Feed Banner',
                'placement' => 'infeed',
                'dimensions' => '600x160',
                'price_ngn_per_day' => 5000,
                'price_usd_per_day' => 6,
                'description' => 'Appears between job listings in the main feed. Seen by every active job seeker.',
                'is_active' => true,
                'is_vacant' => true,
            ]
        );

        // In-blog-feed banner — shows between blog posts in the feed
        AdvertSlot::updateOrCreate(
            ['slug' => 'infeed-blog-post-banner'],
            [
                'name' => 'In-Feed Blog Post Banner',
                'placement' => 'infeed-blog',
                'dimensions' => '600x160',
                'price_ngn_per_day' => 5000,
                'price_usd_per_day' => 6,
                'description' => 'Appears between blog posts in the main feed. Seen by every active blog reader.',
                'is_active' => true,
                'is_vacant' => true,
            ]
        );

        // In-travel-feed banner — shows between travel deals in the feed
        AdvertSlot::updateOrCreate(
            ['slug' => 'infeed-travel-deals-banner'],
            [
                'name' => 'In-Feed Travel Deals Banner',
                'placement' => 'infeed-travel-deals',
                'dimensions' => '600x160',
                'price_ngn_per_day' => 5000,
                'price_usd_per_day' => 6,
                'description' => 'Appears between travel deals in the main feed. Seen by every active travel deal reader.',
                'is_active' => true,
                'is_vacant' => true,
            ]
        );

        // In-blog-details banner — shows between post details in the view page
        AdvertSlot::updateOrCreate(
            ['slug' => 'in-blog-details-banner'],
            [
                'name' => 'In-Blog Details Banner',
                'placement' => 'inblog-details',
                'dimensions' => '600x160',
                'price_ngn_per_day' => 5000,
                'price_usd_per_day' => 6,
                'description' => 'Appears between blog post details in the view page. Seen by every user that read our blog post.',
                'is_active' => true,
                'is_vacant' => true,
            ]
        );

        // In-job-details banner — shows between job details in the view page
        AdvertSlot::updateOrCreate(
            ['slug' => 'in-job-details-banner'],
            [
                'name' => 'In-Job Details Banner',
                'placement' => 'injob-details',
                'dimensions' => '600x160',
                'price_ngn_per_day' => 5000,
                'price_usd_per_day' => 6,
                'description' => 'Appears between job details in the view page. Seen by every user that read our job details.',
                'is_active' => true,
                'is_vacant' => true,
            ]
        );

        // In-travel-details banner — shows between travel details in the view page
        AdvertSlot::updateOrCreate(
            ['slug' => 'in-travel-details-banner'],
            [
                'name' => 'In-Travel Details Banner',
                'placement' => 'intravel-details',
                'dimensions' => '600x160',
                'price_ngn_per_day' => 5000,
                'price_usd_per_day' => 6,
                'description' => 'Appears between travel details in the view page. Seen by every user that read our travel details.',
                'is_active' => true,
                'is_vacant' => true,
            ]
        );
    }
}
