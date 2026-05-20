<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdvertRequest;
use App\Models\Setting;
use Illuminate\Http\Request;
use App\Services\BrevoService;
use Illuminate\Validation\ValidationException;

class AdvertRequestController extends Controller
{
    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name'         => 'required|string|max:255',
                'company_name' => 'nullable|string|max:255',
                'email'        => 'required|email|max:255',
                'phone_number' => 'nullable|string|max:255',
                'message'      => 'required|string',
            ]);

            $advertRequest = AdvertRequest::create($validated);

            // Send email to admin using Brevo
            $brevo = app(BrevoService::class);
            
            // Fetch settings
            $adminEmail = Setting::get('admin_email', env('ADMIN_EMAIL', 'admin@careerflow.com'));
            $frontendUrl = Setting::get('frontend_url', env('FRONTEND_URL', 'http://localhost:3000'));
            
            $htmlContent = view('emails.admin.advert-request', [
                'advertRequest' => $advertRequest,
                'frontendUrl' => $frontendUrl
            ])->render();

            try {
                $brevo->sendEmail(
                    $adminEmail,
                    'CareerFlow Admin',
                    'New Advertisement Inquiry: ' . $advertRequest->name,
                    $htmlContent
                );
            } catch (\Exception $e) {
                \Log::error("Failed to send advert inquiry email via Brevo: " . $e->getMessage());
            }

            return response()->json([
                'message' => 'Your request has been sent successfully!',
                'data'    => $advertRequest
            ], 201);

        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to process request'], 500);
        }
    }
}
