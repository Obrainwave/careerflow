<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\OfferLetter;
use App\Models\Company;
use App\Services\OfferLetterService;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class OfferLetterController extends Controller
{
    /**
     * Show the offer letter for an application.
     */
    public function show(Request $request, $appId)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            $application = JobApplication::whereHas('jobPosting', function($query) use ($companyIds) {
                $query->whereIn('company_id', $companyIds);
            })->findOrFail($appId);

            $offer = OfferLetter::where('application_id', $application->id)->first();
            
            if (!$offer) {
                return response()->json(null);
            }

            return response()->json($offer);
        } catch (\Exception $e) {
            Log::error('Failed to fetch offer letter: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch offer letter'], 500);
        }
    }

    /**
     * Download the offer letter PDF.
     */
    public function download(Request $request, $appId)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            $application = JobApplication::whereHas('jobPosting', function($query) use ($companyIds) {
                $query->whereIn('company_id', $companyIds);
            })->findOrFail($appId);

            $offer = OfferLetter::where('application_id', $application->id)->firstOrFail();

            if (!$offer->pdf_path || !\Illuminate\Support\Facades\Storage::exists($offer->pdf_path)) {
                return response()->json(['error' => 'PDF not found'], 404);
            }

            $disk = config('filesystems.default');
            $mimeType = \Illuminate\Support\Facades\Storage::disk($disk)->mimeType($offer->pdf_path);
            $filename = "Offer_Letter_" . ($application->candidate->first_name ?? 'Candidate') . ".pdf";

            return response()->streamDownload(function() use ($offer, $disk) {
                echo \Illuminate\Support\Facades\Storage::disk($disk)->get($offer->pdf_path);
            }, $filename, [
                'Content-Type' => $mimeType,
                'Content-Disposition' => 'inline; filename="' . $filename . '"',
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to download offer letter: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to download offer letter'], 500);
        }
    }

    /**
     * Draft or update an offer letter.
     */
    public function draft(Request $request, $appId)
    {
        try {
            $request->validate([
                'letter_body' => 'required|string',
                'salary_offered' => 'nullable|numeric',
                'currency' => 'nullable|string|max:10',
                'start_date' => 'nullable|date',
            ]);

            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            $application = JobApplication::whereHas('jobPosting', function($query) use ($companyIds) {
                $query->whereIn('company_id', $companyIds);
            })->findOrFail($appId);

            $offer = OfferLetter::updateOrCreate(
                ['application_id' => $application->id],
                [
                    'issued_by' => $request->user()->id,
                    'letter_body' => $request->body ?? $request->letter_body,
                    'salary_offered' => $request->salary_offered,
                    'currency' => $request->currency,
                    'start_date' => $request->start_date,
                    'status' => 'draft',
                ]
            );

            return response()->json($offer);
        } catch (\Exception $e) {
            Log::error('Failed to draft offer letter: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to draft offer letter'], 500);
        }
    }

    /**
     * Issue an offer letter (Generate PDF and notify).
     */
    public function issue(Request $request, $appId, OfferLetterService $offerLetterService, NotificationService $notificationService)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            $application = JobApplication::whereHas('jobPosting', function($query) use ($companyIds) {
                $query->whereIn('company_id', $companyIds);
            })->findOrFail($appId);

            $offer = OfferLetter::where('application_id', $application->id)->firstOrFail();

            if ($offer->status !== 'draft') {
                return response()->json(['error' => 'Offer letter is already issued'], 400);
            }

            // Generate PDF
            $pdfPath = $offerLetterService->generatePdf($offer);

            $offer->update([
                'pdf_path' => $pdfPath,
                'status' => 'issued',
                'issued_at' => now(),
            ]);

            // Manual trigger notification
            $notificationService->sendOfferIssuedEmail($application, $offer);

            app(\App\Services\TimelineService::class)->log(
                $application->id,
                'offer_issued',
                [
                    'offer_id' => $offer->id,
                    'salary' => $offer->currency . ' ' . $offer->salary_offered,
                    'start_date' => $offer->start_date ? $offer->start_date->format('M j, Y') : null
                ],
                $request->user()->id
            );

            return response()->json($offer);
        } catch (\Exception $e) {
            Log::error('Failed to issue offer letter: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to issue offer letter'], 500);
        }
    }

    /**
     * Resend the offer letter email.
     */
    public function resend(Request $request, $appId, NotificationService $notificationService)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            $application = JobApplication::whereHas('jobPosting', function($query) use ($companyIds) {
                $query->whereIn('company_id', $companyIds);
            })->findOrFail($appId);

            $offer = OfferLetter::where('application_id', $application->id)->firstOrFail();

            if ($offer->status !== 'issued') {
                return response()->json(['error' => 'Offer letter is not issued yet'], 400);
            }

            $notificationService->sendOfferIssuedEmail($application, $offer);

            return response()->json(['success' => true]);
        } catch (\Exception $e) {
            Log::error('Failed to resend offer email: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to resend offer email'], 500);
        }
    }

    /**
     * Preview the draft offer letter PDF directly without issuing.
     */
    public function preview(Request $request, $appId, OfferLetterService $offerLetterService)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            $application = JobApplication::whereHas('jobPosting', function($query) use ($companyIds) {
                $query->whereIn('company_id', $companyIds);
            })->findOrFail($appId);

            $offer = OfferLetter::where('application_id', $application->id)->firstOrFail();

            // Use the service to generate a temporary PDF
            $pdfPath = $offerLetterService->generatePdf($offer);
            
            $disk = config('filesystems.default');
            $mimeType = \Illuminate\Support\Facades\Storage::disk($disk)->mimeType($pdfPath);
            $filename = "Offer_Preview_" . ($application->candidate->first_name ?? 'Candidate') . ".pdf";

            return response()->streamDownload(function() use ($pdfPath, $disk) {
                echo \Illuminate\Support\Facades\Storage::disk($disk)->get($pdfPath);
            }, $filename, [
                'Content-Type' => $mimeType,
                'Content-Disposition' => 'inline; filename="' . $filename . '"',
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to preview offer letter: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to preview offer letter'], 500);
        }
    }

    /**
     * Delete an offer letter so the employer can issue a fresh one.
     */
    public function destroy(Request $request, $appId)
    {
        try {
            $companyIds = Company::where('user_id', $request->user()->id)->pluck('id');
            $application = JobApplication::whereHas('jobPosting', function($query) use ($companyIds) {
                $query->whereIn('company_id', $companyIds);
            })->findOrFail($appId);

            $offer = OfferLetter::where('application_id', $application->id)->firstOrFail();

            if ($offer->pdf_path && \Illuminate\Support\Facades\Storage::exists($offer->pdf_path)) {
                \Illuminate\Support\Facades\Storage::delete($offer->pdf_path);
            }

            $offer->delete();

            app(\App\Services\TimelineService::class)->log(
                $application->id,
                'offer_deleted',
                null,
                $request->user()->id
            );

            return response()->json(['success' => true]);
        } catch (\Exception $e) {
            Log::error('Failed to delete offer letter: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete offer letter'], 500);
        }
    }
}
