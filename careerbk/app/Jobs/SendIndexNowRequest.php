<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SendIndexNowRequest implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $tries = 3;
    public $backoff = 60;

    public function __construct(protected array $urls)
    {
    }

    public function handle(): void
    {
        try {
            $key = config('services.indexnow.key');
            $keyLocation = config('services.indexnow.key_location');
            $endpoint = config('services.indexnow.endpoint', 'https://api.indexnow.org/indexnow');

            if (empty($key)) {
                throw new \InvalidArgumentException('INDEXNOW key is not configured. Set INDEXNOW_KEY or INDEXNOW_KEY_LOCATION.');
            }

            // Determine host from the first URL
            $firstUrl = $this->urls[0] ?? null;
            if (!$firstUrl) {
                throw new \InvalidArgumentException('No URLs provided for IndexNow submission.');
            }

            $host = parse_url($firstUrl, PHP_URL_HOST);

            if (empty($keyLocation)) {
                // Default keyLocation is frontend root + /{key}.txt
                $frontend = config('services.frontend_url') ?: config('app.frontend_url');
                $keyLocation = rtrim($frontend, '/') . '/' . $key . '.txt';
            }

            $payload = [
                'host' => $host,
                'key' => $key,
                'keyLocation' => $keyLocation,
                'urlList' => array_values($this->urls),
            ];

            $response = Http::withHeaders(['Content-Type' => 'application/json; charset=utf-8'])
                ->post($endpoint, $payload);

            if ($response->failed()) {
                throw new \RuntimeException('IndexNow API failed: ' . $response->body());
            }

            Log::info('IndexNow submission success for ' . implode(',', $this->urls));
        } catch (\Exception $e) {
            Log::error('IndexNow Job failed: ' . $e->getMessage());
            throw $e;
        }
    }
}
