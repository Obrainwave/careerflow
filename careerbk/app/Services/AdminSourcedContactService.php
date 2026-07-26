<?php

namespace App\Services;

use App\Models\JobPosting;
use App\Models\AdminContactReveal;
use Exception;
use Illuminate\Support\Facades\Log;

class AdminSourcedContactService
{
    /**
     * Reveal the admin-sourced contact for a job.
     *
     * @param JobPosting $job
     * @param int $userId
     * @return array
     * @throws Exception
     */
    public function reveal(JobPosting $job, int $userId): array
    {
        if (empty($job->admin_sourced_contact)) {
            throw new Exception("This job does not have an admin-sourced contact.", 404);
        }

        try {
            AdminContactReveal::firstOrCreate(
                [
                    'job_posting_id' => $job->id,
                    'user_id' => $userId,
                ],
                [
                    'revealed_at' => now(),
                ]
            );

            return $job->admin_sourced_contact;
        } catch (Exception $e) {
            Log::error('AdminSourcedContactService@reveal failed: ' . $e->getMessage());
            throw new Exception("Failed to record contact reveal.", 500);
        }
    }
}
