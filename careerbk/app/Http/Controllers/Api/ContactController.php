<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use App\Models\Setting;
use App\Mail\AdminContactAlert;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Validator;

class ContactController extends Controller
{
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'subject' => 'nullable|string|max:255',
            'message' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $contactMessage = ContactMessage::create($validator->validated());

        // Send email to admin
        $adminEmail = Setting::get('admin_alert_email');
        if ($adminEmail) {
            try {
                Mail::to($adminEmail)->send(new AdminContactAlert($contactMessage));
            } catch (\Exception $e) {
                // Log error but don't fail the request
                \Log::error('Failed to send contact alert email: ' . $e->getMessage());
            }
        }

        return response()->json([
            'message' => 'Message sent successfully',
            'data' => $contactMessage
        ], 201);
    }
}
