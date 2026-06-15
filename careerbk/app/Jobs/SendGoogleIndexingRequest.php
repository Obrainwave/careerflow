<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SendGoogleIndexingRequest implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $tries = 3;
    public $backoff = 60;

    /**
     * Create a new job instance.
     * @param string $action 'URL_UPDATED' or 'URL_DELETED'
     */
    public function __construct(
        protected string $url,
        protected string $action = 'URL_UPDATED'
    ) {}

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        try {
            // 1. Fetch the OAuth2 Bearer Access Token using native PHP + Laravel HTTP
            $accessToken = $this->getGoogleAccessToken();

            // 2. Dispatch the request to the Google Indexing API endpoint
            $response = Http::withToken($accessToken)
                ->acceptJson()
                ->asJson()
                ->post('https://indexing.googleapis.com/v3/urlNotifications:publish', [
                    'url' => $this->url,
                    'type' => $this->action,
                ]);

            if ($response->failed()) {
                throw new \Exception("Google Indexing API failed: " . $response->body());
            }

            Log::info("Google Indexing API Success: {$this->action} for {$this->url}");
        } catch (\InvalidArgumentException $e) {
            // Configuration error - log it and don't retry by failing immediately
            Log::error("Google Indexing configuration error: " . $e->getMessage());
            $this->fail($e);
        } catch (\Exception $e) {
            Log::error("Google Indexing Job failed: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Generate OAuth2 Access Token via JWT assertion profile without using the SDK.
     */
    protected function getGoogleAccessToken(): string
    {
        $credentials = null;

        // 1. Try reading from environment variable first (Best Practice for Production)
        $envSecret = config('services.google_indexing.credentials');
        if (!empty($envSecret)) {
            // The secret can be stored as a raw JSON string or base64-encoded string in .env
            $decoded = base64_decode($envSecret, true);
            $jsonString = $decoded !== false && json_decode($decoded) ? $decoded : $envSecret;
            $credentials = json_decode($jsonString, true);
        } 
        // 2. Fallback to physical file (Good for local development)
        else {
            $keyPath = storage_path('app/secure/google-indexing-credentials.json');
            if (file_exists($keyPath)) {
                $credentials = json_decode(file_get_contents($keyPath), true);
            }
        }

        if (!$credentials) {
            throw new \InvalidArgumentException("Google credentials missing. Please set GOOGLE_INDEXING_CREDENTIALS in .env or place file at storage/app/secure/google-indexing-credentials.json.");
        }
        
        if (!isset($credentials['private_key']) || !isset($credentials['client_email'])) {
            throw new \InvalidArgumentException("Invalid Google credentials format in {$keyPath}.");
        }

        $privateKey = $credentials['private_key'];
        $clientEmail = $credentials['client_email'];
        $tokenUri = $credentials['token_uri'] ?? 'https://oauth2.googleapis.com/token';

        // Build the JWT header and assertion claims payload
        $header = $this->base64UrlEncode(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
        
        $now = time();
        $payload = $this->base64UrlEncode(json_encode([
            'iss' => $clientEmail,
            'scope' => 'https://www.googleapis.com/auth/indexing',
            'aud' => $tokenUri,
            'exp' => $now + 3600,
            'iat' => $now,
        ]));

        $signatureInput = "{$header}.{$payload}";
        $signature = '';

        // Sign the assertion payload with RS256 algorithm using the private key
        if (!openssl_sign($signatureInput, $signature, $privateKey, OPENSSL_ALGO_SHA256)) {
            throw new \RuntimeException("Failed to sign JWT assertion profile.");
        }

        $jwt = "{$signatureInput}." . $this->base64UrlEncode($signature);

        // Exchange the self-signed JWT for an explicit access token string
        $tokenResponse = Http::asForm()->post($tokenUri, [
            'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
            'assertion'  => $jwt,
        ]);

        if ($tokenResponse->failed()) {
            throw new \RuntimeException("OAuth2 Token exchange failed: " . $tokenResponse->body());
        }

        return $tokenResponse->json('access_token');
    }

    /**
     * Base64 URL safe helper function
     */
    protected function base64UrlEncode(string $data): string 
    {
        return str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($data));
    }
}
