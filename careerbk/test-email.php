<?php

use App\Models\Company;
use App\Models\JobPosting;
use App\Models\User;
use App\Models\Resume;
use App\Mail\SourcedJobCandidateReportMail;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// Force sync queue driver so email sends immediately instead of queuing
config(['queue.default' => 'sync']);

DB::beginTransaction();

try {
    // 1. Grab a real category ID (FK required on job_postings)
    $categoryId = DB::table('categories')->value('id');
    if (!$categoryId) {
        echo "No category found in DB.\n";
        DB::rollBack();
        exit;
    }

    // 2. Fetch or Create Employer User
    $employerUser = User::firstOrCreate(
        ['email' => 'olaiwolaakeem@gmail.com'],
        [
            'name' => 'Akeem (Employer)',
            'account' => 2, // Employer account type
            'password' => \Illuminate\Support\Facades\Hash::make('password'),
        ]
    );

    // 3. Create company — only name & slug are NOT NULL
    $companyId = DB::table('companies')->insertGetId([
        'user_id'    => $employerUser->id,
        'name'       => 'ZuqoLab Tech',
        'slug'       => 'zuqolab-tech-' . Str::random(5),
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    $company = Company::find($companyId);
    $company->contact_email  = 'olaiwolaakeem@gmail.com';
    $company->contact_person = 'Akeem';

    // 4. Create users + resumes (full_name & email are NOT NULL on resumes)
    $user1 = User::factory()->create(['name' => 'Alice Johnson']);
    DB::table('resumes')->insert(['user_id' => $user1->id, 'full_name' => 'Alice Johnson', 'email' => $user1->email, 'summary' => 'Senior Backend Developer with 5 years of Laravel experience.', 'created_at' => now(), 'updated_at' => now()]);
    $resume1 = Resume::where('user_id', $user1->id)->first();

    $user2 = User::factory()->create(['name' => 'Bob Smith']);
    DB::table('resumes')->insert(['user_id' => $user2->id, 'full_name' => 'Bob Smith', 'email' => $user2->email, 'summary' => 'Full-stack engineer focusing on React and Node.js.', 'created_at' => now(), 'updated_at' => now()]);
    $resume2 = Resume::where('user_id', $user2->id)->first();

    $user3 = User::factory()->create(['name' => 'Charlie Davis']);
    DB::table('resumes')->insert(['user_id' => $user3->id, 'full_name' => 'Charlie Davis', 'email' => $user3->email, 'summary' => 'Product designer with a knack for beautiful UI.', 'created_at' => now(), 'updated_at' => now()]);
    $resume3 = Resume::where('user_id', $user3->id)->first();

    // 4. Create job postings — required: category_id, company_id, title, slug, description
    $job1Id = DB::table('job_postings')->insertGetId([
        'category_id'    => $categoryId,
        'company_id'     => $companyId,
        'title'          => 'Senior Laravel Engineer',
        'slug'           => 'snr-lar-' . Str::random(5),
        'description'    => 'Test job posting.',
        'is_sourced_job' => true,
        'created_at'     => now(),
        'updated_at'     => now(),
    ]);

    $job2Id = DB::table('job_postings')->insertGetId([
        'category_id'    => $categoryId,
        'company_id'     => $companyId,
        'title'          => 'Product Designer',
        'slug'           => 'prd-dsg-' . Str::random(5),
        'description'    => 'Test job posting.',
        'is_sourced_job' => true,
        'created_at'     => now(),
        'updated_at'     => now(),
    ]);

    // 5. Create applications — required: job_posting_id, user_id (stage has default 'applied')
    DB::table('job_applications')->insert(['job_posting_id' => $job1Id, 'user_id' => $user1->id, 'resume_id' => $resume1->id, 'created_at' => now(), 'updated_at' => now()]);
    DB::table('job_applications')->insert(['job_posting_id' => $job1Id, 'user_id' => $user2->id, 'resume_id' => $resume2->id, 'created_at' => now(), 'updated_at' => now()]);
    DB::table('job_applications')->insert(['job_posting_id' => $job2Id, 'user_id' => $user3->id, 'resume_id' => $resume3->id, 'created_at' => now(), 'updated_at' => now()]);

    // 6. Reload with relations
    $jobsWithApplicants = JobPosting::whereIn('id', [$job1Id, $job2Id])
        ->with(['applications.user', 'applications.resume'])
        ->get();

    // 7. Generate dummy URLs and save token
    $token        = Str::random(64);
    
    // Actually save the token to the company so the link works!
    DB::table('companies')->where('id', $companyId)->update([
        'employer_claim_token' => $token,
        'employer_claim_token_expires_at' => now()->addDays(7),
    ]);

    $claimUrl     = config('app.frontend_url') . '/register/claim/' . $token;
    $unsubscribeUrl = config('app.frontend_url') . '/unsubscribe/employer-report/' . $token;

    // 8. Send
    echo "Sending test email to olaiwolaakeem@gmail.com...\n";
    Mail::to('olaiwolaakeem@gmail.com')->send(new SourcedJobCandidateReportMail(
        $company,
        $jobsWithApplicants,
        $claimUrl,
        $unsubscribeUrl
    ));
    echo "Done! Check your inbox.\n";

} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
} finally {
    DB::commit();
}
