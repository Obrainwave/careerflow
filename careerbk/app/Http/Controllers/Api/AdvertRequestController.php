<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdvertRequest;
use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use App\Mail\AdminAdvertRequestMail;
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

            // Send email to admin using queued mailable
            $adminEmail = Setting::get('admin_email', env('ADMIN_EMAIL', 'admin@careerflow.com'));
            $frontendUrl = Setting::get('frontend_url', env('FRONTEND_URL', 'http://localhost:3000'));
            
            try {
                Mail::to($adminEmail)->queue(new AdminAdvertRequestMail($advertRequest, $frontendUrl));
            } catch (\Exception $e) {
                \Log::error("Failed to send advert inquiry email: " . $e->getMessage());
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
