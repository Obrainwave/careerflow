<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GuardianService
{
    protected $baseUrl;
    protected $apiKey;

    public function __construct()
    {
        $this->baseUrl = config('services.guardian.base_url', 'https://content.guardianapis.com');
        $this->apiKey = config('services.guardian.key');
    }

    /**
     * Search for articles based on tags or query.
     */
    public function searchArticles(array $params = [])
    {
        if (!$this->apiKey) {
            $msg = 'Guardian API Key is missing.';
            Log::error($msg);
            throw new \Exception($msg);
        }

        try {
            $response = Http::get("{$this->baseUrl}/search", array_merge([
                'api-key' => $this->apiKey,
                'show-fields' => 'all', // Get body, trailText, headline, thumbnail
                'page-size' => 10,
            ], $params));

            if ($response->successful()) {
                return $response->json('response');
            }

            $msg = 'Guardian API request failed: ' . $response->body();
            Log::error($msg);
            throw new \Exception($msg);
        } catch (\Exception $e) {
            Log::error('Guardian API error: ' . $e->getMessage());
            throw $e;
        }
    }
}
