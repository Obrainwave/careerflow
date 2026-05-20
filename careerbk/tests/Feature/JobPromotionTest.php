<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Company;
use App\Models\JobPosting;
use App\Models\JobPromotion;
use App\Models\JobPromotionPackage;
use App\Models\Transaction;
use App\Http\Controllers\Api\Employer\PaymentController;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use Carbon\Carbon;
use ReflectionMethod;

class JobPromotionTest extends TestCase
{
    use RefreshDatabase;

    public function test_reboost_duration_logic()
    {
        // 1. Create a user, company, category, and job posting
        $user = User::factory()->create();
        $company = Company::create([
            'user_id' => $user->id,
            'name' => 'Acme Corp',
            'slug' => 'acme-corp',
        ]);
        $category = \App\Models\Category::create([
            'name' => 'Tech',
            'slug' => 'tech',
            'type' => 'job',
        ]);
        $job = JobPosting::create([
            'company_id' => $company->id,
            'category_id' => $category->id,
            'title' => 'Software Engineer',
            'slug' => 'software-engineer',
            'description' => 'Great job',
            'is_active' => true,
        ]);

        // 2. Create promotion packages
        $lowPackage = JobPromotionPackage::create([
            'name' => 'Low Tier Boost',
            'price_ngn_per_day' => 1000.00,
            'price_usd_per_day' => 2.00,
            'features' => ['homepage_featured' => true],
            'is_active' => true,
            'sort_order' => 1,
        ]);

        $highPackage = JobPromotionPackage::create([
            'name' => 'High Tier Boost',
            'price_ngn_per_day' => 5000.00,
            'price_usd_per_day' => 10.00,
            'features' => ['homepage_featured' => true],
            'is_active' => true,
            'sort_order' => 2,
        ]);

        // 3. Activate the first low-tier promotion (e.g. 7 days)
        $promo1 = JobPromotion::create([
            'job_posting_id' => $job->id,
            'job_promotion_package_id' => $lowPackage->id,
            'company_id' => $company->id,
            'days_purchased' => 7,
            'currency_paid' => 'NGN',
            'amount_paid' => 7000.00,
            'status' => 'pending',
        ]);

        $txn1 = Transaction::create([
            'user_id' => $user->id,
            'company_id' => $company->id,
            'amount' => 7000.00,
            'currency' => 'NGN',
            'status' => 'pending',
            'reference' => 'TXN-1',
            'gateway' => 'paystack',
            'page_type' => 'promotion',
            'transactionable_type' => JobPromotion::class,
            'transactionable_id' => $promo1->id,
            'metadata' => [
                'type' => 'job_promotion',
                'job_promotion_id' => $promo1->id,
            ],
        ]);

        // Call the protected activateProduct method using Reflection
        $controller = new PaymentController();
        $method = new ReflectionMethod(PaymentController::class, 'activateProduct');
        $method->setAccessible(true);
        $method->invoke($controller, $txn1);

        $promo1->refresh();
        $job->refresh();

        $this->assertEquals('active', $promo1->status);
        $this->assertTrue(Carbon::parse($promo1->ends_at)->isFuture());
        $this->assertTrue($job->is_promoted);

        $originalEndsAt = Carbon::parse($promo1->ends_at);

        // 4. Reboost to EQUAL OR LOWER pricing package (e.g. another lowPackage for 5 days) -> duration should be ADDED
        $promo2 = JobPromotion::create([
            'job_posting_id' => $job->id,
            'job_promotion_package_id' => $lowPackage->id,
            'company_id' => $company->id,
            'days_purchased' => 5,
            'currency_paid' => 'NGN',
            'amount_paid' => 5000.00,
            'status' => 'pending',
        ]);

        $txn2 = Transaction::create([
            'user_id' => $user->id,
            'company_id' => $company->id,
            'amount' => 5000.00,
            'currency' => 'NGN',
            'status' => 'pending',
            'reference' => 'TXN-2',
            'gateway' => 'paystack',
            'page_type' => 'promotion',
            'transactionable_type' => JobPromotion::class,
            'transactionable_id' => $promo2->id,
            'metadata' => [
                'type' => 'job_promotion',
                'job_promotion_id' => $promo2->id,
            ],
        ]);

        $method->invoke($controller, $txn2);

        $promo1->refresh();
        $promo2->refresh();
        $job->refresh();

        // Old promotion should be marked expired/completed, and ends_at should be now
        $this->assertEquals('expired', $promo1->status);
        
        // New promotion should have starts_at = now, and ends_at = originalEndsAt + 5 days
        $this->assertEquals('active', $promo2->status);
        $expectedEndsAt = $originalEndsAt->copy()->addDays(5);
        $this->assertEquals($expectedEndsAt->toDateString(), Carbon::parse($promo2->ends_at)->toDateString());
        $this->assertEquals($expectedEndsAt->toDateString(), Carbon::parse($job->promotion_ends_at)->toDateString());

        // 5. Reboost to HIGHER pricing package (e.g. highPackage for 10 days) -> duration should be RESET (10 days from now)
        $promo3 = JobPromotion::create([
            'job_posting_id' => $job->id,
            'job_promotion_package_id' => $highPackage->id,
            'company_id' => $company->id,
            'days_purchased' => 10,
            'currency_paid' => 'NGN',
            'amount_paid' => 50000.00,
            'status' => 'pending',
        ]);

        $txn3 = Transaction::create([
            'user_id' => $user->id,
            'company_id' => $company->id,
            'amount' => 50000.00,
            'currency' => 'NGN',
            'status' => 'pending',
            'reference' => 'TXN-3',
            'gateway' => 'paystack',
            'page_type' => 'promotion',
            'transactionable_type' => JobPromotion::class,
            'transactionable_id' => $promo3->id,
            'metadata' => [
                'type' => 'job_promotion',
                'job_promotion_id' => $promo3->id,
            ],
        ]);

        $method->invoke($controller, $txn3);

        $promo2->refresh();
        $promo3->refresh();
        $job->refresh();

        // Old promotion (promo2) should be expired
        $this->assertEquals('expired', $promo2->status);

        // New promotion should start now and end in exactly 10 days from now (reset)
        $this->assertEquals('active', $promo3->status);
        $expectedEndsAtReset = Carbon::now()->addDays(10);
        $this->assertEquals($expectedEndsAtReset->toDateString(), Carbon::parse($promo3->ends_at)->toDateString());
        $this->assertEquals($expectedEndsAtReset->toDateString(), Carbon::parse($job->promotion_ends_at)->toDateString());
    }
}
