<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ScraperService
{
    protected $baseUrl;
    protected $token;

    public function __construct()
    {
        $this->baseUrl = config('services.scraper.url');
        $this->token = config('services.scraper.token');
    }

    /**
     * Trigger the standalone scraper service for a list of targets.
     */
    public function triggerScrape(array $targets, array $options = [])
    {
        try {
            $payload = [
                'targets' => $targets,
                'callback_url' => env('SCRAPER_CALLBACK_URL', 'http://web/api/ingest')
            ];

            if (isset($options['user_agent'])) {
                $payload['user_agent'] = $options['user_agent'];
            }

            if (isset($options['extra_headers'])) {
                $payload['extra_headers'] = $options['extra_headers'];
            }

            if (isset($options['proxy'])) {
                $payload['proxy'] = $options['proxy'];
            }

            if (isset($options['http_version'])) {
                $payload['http_version'] = $options['http_version'];
            }

            if (isset($options['session_id'])) {
                $payload['session_id'] = $options['session_id'];
            }

            $response = Http::withToken($this->token)
                ->post("{$this->baseUrl}/scrape", $payload);

            if ($response->successful()) {
                Log::info("Scraper triggered successfully for " . count($targets) . " targets.");
                return true;
            }

            Log::error("Failed to trigger scraper: " . $response->body());
            return false;
        } catch (\Exception $e) {
            Log::error("Error calling scraper service: " . $e->getMessage());
            return false;
        }
    }
}
