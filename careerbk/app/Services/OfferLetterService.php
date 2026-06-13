<?php

namespace App\Services;

use App\Models\OfferLetter;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class OfferLetterService
{
    /**
     * Generate the PDF using Browserless and store it.
     */
    public function generatePdf(OfferLetter $offerLetter): string
    {
        try {
            $html = $this->buildHtml($offerLetter);
            $filename = "offer_letters/offer_{$offerLetter->id}.pdf";

            $browserlessUrl = rtrim(config('services.browserless.url', 'http://browserless:3000'), '/');

            $response = Http::timeout(90)
                ->withHeaders(['Content-Type' => 'application/json'])
                ->post("{$browserlessUrl}/pdf", [
                    'html' => $html,
                    'options' => [
                        'format'          => 'A4',
                        'printBackground' => true,
                        'margin' => [
                            'top'    => '20mm',
                            'right'  => '20mm',
                            'bottom' => '20mm',
                            'left'   => '20mm',
                        ],
                    ],
                ]);

            if (!$response->successful()) {
                throw new \RuntimeException(
                    "Browserless returned HTTP {$response->status()}: " . $response->body()
                );
            }

            if (Storage::exists($filename)) {
                Storage::delete($filename);
            }
            Storage::put($filename, $response->body());

            return $filename;
        } catch (\Throwable $e) {
            Log::error("Offer letter PDF generation failed for offer #{$offerLetter->id}: " . $e->getMessage());
            throw $e;
        }
    }

    private function buildHtml(OfferLetter $offerLetter): string
    {
        $application = $offerLetter->application;
        $company = $application->jobPosting->company;
        
        $candidateName = e($application->user->name);
        $companyName = e($company->name);
        $jobTitle = e($application->jobPosting->title);
        $jobPosting = $application->jobPosting;
        
        $docDate = $offerLetter->issued_at ? \Carbon\Carbon::parse($offerLetter->issued_at)->format('F j, Y') : now()->format('F j, Y');
        $startDate = $offerLetter->start_date ? \Carbon\Carbon::parse($offerLetter->start_date)->format('F j, Y') : 'TBD';
        $salary = $offerLetter->salary_offered ? number_format($offerLetter->salary_offered) . ' ' . e($offerLetter->currency) : 'TBD';
        
        $compensationLabel = 'Base Salary';
        if ($jobPosting->type === 'contract' || $jobPosting->type === 'contractor') {
            $compensationLabel = 'Contract Amount';
        } elseif (isset($jobPosting->salary_metadata['period'])) {
            $period = strtolower($jobPosting->salary_metadata['period']);
            if ($period === 'hourly') {
                $compensationLabel = 'Hourly Rate';
            } elseif ($period === 'monthly') {
                $compensationLabel = 'Monthly Pay';
            } elseif ($period === 'yearly') {
                $compensationLabel = 'Annual Salary';
            } else {
                $compensationLabel = ucfirst($period) . ' Pay';
            }
        }

        $logoHtml = '';
        if ($company->logo) {
            $logoBase64 = null;
            $mimeType = 'image/png';
            
            try {
                if (str_starts_with($company->logo, '/storage/')) {
                    $relativePath = str_replace('/storage/', '', $company->logo);
                    if (\Illuminate\Support\Facades\Storage::disk('public')->exists($relativePath)) {
                        $content = \Illuminate\Support\Facades\Storage::disk('public')->get($relativePath);
                        $mimeType = \Illuminate\Support\Facades\Storage::disk('public')->mimeType($relativePath);
                        $logoBase64 = base64_encode($content);
                    }
                } elseif (str_starts_with($company->logo, 'http')) {
                    $response = \Illuminate\Support\Facades\Http::get($company->logo);
                    if ($response->successful()) {
                        $content = $response->body();
                        $mimeType = $response->header('Content-Type') ?? 'image/png';
                        $logoBase64 = base64_encode($content);
                    }
                }
            } catch (\Exception $e) {
                \Illuminate\Support\Facades\Log::warning("Could not load logo for PDF: " . $e->getMessage());
            }

            if ($logoBase64) {
                $logoHtml = "<img src='data:{$mimeType};base64,{$logoBase64}' alt='{$companyName} Logo' style='max-height: 50px; max-width: 150px; object-fit: contain;'>";
            }
        }

        // Base styles for the letter
        return "
<!DOCTYPE html>
<html>
<head>
    <meta charset='UTF-8'>
    <style>
        body { 
            font-family: 'Helvetica Neue', Arial, sans-serif; 
            color: #1a202c; 
            line-height: 1.6;
            font-size: 14px;
        }
        .header {
            border-bottom: 2px solid #e2e8f0;
            padding-bottom: 20px;
            margin-bottom: 30px;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
        }
        .company-name {
            font-size: 24px;
            font-weight: bold;
            color: #2d3748;
        }
        .date {
            color: #718096;
            font-size: 14px;
        }
        .content {
            margin-bottom: 40px;
        }
        .footer {
            margin-top: 50px;
            padding-top: 20px;
            border-top: 1px solid #e2e8f0;
            font-size: 12px;
            color: #a0aec0;
            text-align: center;
        }
    </style>
</head>
<body>
    <div class='header'>
        <div>
            {$logoHtml}
            <div class='company-name' style='margin-top: 10px;'>{$companyName}</div>
        </div>
        <div class='date'>{$docDate}</div>
    </div>

    <div class='content'>
        <div style='margin-bottom: 20px; white-space: pre-wrap;'>
            " . e($offerLetter->letter_body) . "
        </div>
        <div style='background-color: #f7fafc; padding: 15px; border-radius: 8px; margin-top: 20px;'>
            <h3 style='margin-top: 0; color: #2d3748; font-size: 16px;'>Offer Details</h3>
            <table style='width: 100%; text-align: left; border-collapse: collapse;'>
                <tr>
                    <th style='padding: 8px 0; color: #718096; font-weight: normal; width: 120px;'>Position:</th>
                    <td style='padding: 8px 0; font-weight: bold;'>{$jobTitle}</td>
                </tr>
                <tr>
                    <th style='padding: 8px 0; color: #718096; font-weight: normal;'>{$compensationLabel}:</th>
                    <td style='padding: 8px 0; font-weight: bold;'>{$salary}</td>
                </tr>
                <tr>
                    <th style='padding: 8px 0; color: #718096; font-weight: normal;'>Start Date:</th>
                    <td style='padding: 8px 0; font-weight: bold;'>{$startDate}</td>
                </tr>
            </table>
        </div>
    </div>

    <div class='footer'>
        This is an official offer letter generated via CareerFlow for {$companyName}.
    </div>
</body>
</html>";
    }
}
