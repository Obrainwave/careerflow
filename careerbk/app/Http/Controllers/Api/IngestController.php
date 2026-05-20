<?php

namespace App\Http\Controllers\Api;

use App\Jobs\ProcessScrapedContent;
use App\Http\Controllers\Controller;
use App\Models\ScrapingSession;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class IngestController extends Controller
{
    /**
     * Handle incoming data from the standalone scraper service.
     */
    public function store(Request $request)
    {
        try {
            // Verify internal token
            $token = $request->bearerToken();
            if ($token !== config('services.scraper.token')) {
                return response()->json(['error' => 'Unauthorized'], 403);
            }

            $results = $request->input('results', []);
            $sessionId = $request->input('session_id');
            $type = 'job'; // Default type

            if ($sessionId) {
                $session = ScrapingSession::find($sessionId);
                if ($session) {
                    $type = $session->type;
                }
            }

            foreach ($results as $result) {
                if ($result['status'] === 'success') {
                    // Dispatch job to process the scraped content
                    ProcessScrapedContent::dispatch($result, $sessionId, $type);
                    Log::info("Scraped content received and job dispatched for: {$result['url']} (Type: {$type})");
                } else {

                    Log::error("Scraping failed for: {$result['url']} - Error: {$result['error']}");
                    
                    // Increment processed targets even for failures if we have a session
                    if ($sessionId) {
                        Log::info("Attempting to increment session #{$sessionId} for failed result.");
                        $session = ScrapingSession::find($sessionId);
                        if ($session) {
                            $session->increment('processed_targets');
                            $session->increment('failed_targets');
                            Log::info("Session #{$sessionId} incremented (Failed). New value: {$session->processed_targets}");

                            if ($session->processed_targets >= $session->total_targets) {
                                $session->update(['status' => 'completed', 'completed_at' => now()]);
                                Log::info("Session #{$sessionId} marked as completed.");
                            }
                        } else {
                            Log::warning("Session #{$sessionId} not found in database.");
                        }
                    }
                }
            }

            return response()->json(['message' => 'Ingestion started']);
        } catch (\Exception $e) {
            Log::error("Ingestion failed: " . $e->getMessage(), [
                'request' => $request->all(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'error' => 'Ingestion process failed',
                'details' => $e->getMessage()
            ], 500);
        }
    }
}
