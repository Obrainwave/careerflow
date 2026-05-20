<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use App\Models\Setting;

class BrevoService
{
    public function sendEmail(
        string $toEmail,
        string $toName,
        string $subject,
        string $htmlContent
    ) {
        return Http::withHeaders([
            'accept' => 'application/json',
            'api-key' => config('services.brevo.key'),
            'content-type' => 'application/json',
        ])->post('https://api.brevo.com/v3/smtp/email', [
            'sender' => [
                'name' => Setting::get('brevo_sender_name', config('services.brevo.sender_name')),
                'email' => Setting::get('brevo_sender_email', config('services.brevo.sender_email')),
            ],

            'to' => [
                [
                    'email' => $toEmail,
                    'name' => $toName,
                ]
            ],

            'subject' => $subject,

            'htmlContent' => $htmlContent,
        ])->throw();
    }

    /**
     * Add or update a contact in Brevo and assign to lists.
     */
    public function addContact(string $email, array $attributes = [], array $listIds = [])
    {
        return Http::withHeaders([
            'accept' => 'application/json',
            'api-key' => config('services.brevo.key'),
            'content-type' => 'application/json',
        ])->post('https://api.brevo.com/v3/contacts', [
            'email' => $email,
            'attributes' => (object)$attributes,
            'listIds' => $listIds,
            'updateEnabled' => true,
        ])->throw();
    }
}
