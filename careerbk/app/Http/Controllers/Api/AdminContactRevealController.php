<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobPosting;
use App\Services\AdminSourcedContactService;
use Illuminate\Http\Request;
use Exception;

class AdminContactRevealController extends Controller
{
    protected AdminSourcedContactService $contactService;

    public function __construct(AdminSourcedContactService $contactService)
    {
        $this->contactService = $contactService;
    }

    /**
     * Reveal the admin-sourced contact for a job.
     */
    public function reveal(Request $request, JobPosting $job)
    {
        try {
            $contact = $this->contactService->reveal($job, $request->user()->id);

            return response()->json([
                'success' => true,
                'contact' => $contact,
            ]);
        } catch (Exception $e) {
            $status = $e->getCode();
            if (!is_numeric($status) || $status < 400 || $status >= 600) {
                $status = 500;
            }
            return response()->json([
                'error' => $e->getMessage()
            ], $status);
        }
    }
}
