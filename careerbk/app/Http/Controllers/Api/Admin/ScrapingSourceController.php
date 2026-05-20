<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ScrapingSource;
use App\Models\ScrapingSession;
use App\Services\ScraperService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class ScrapingSourceController extends Controller
{
    public function index()
    {
        try {
            return response()->json(['data' => ScrapingSource::all()]);
        } catch (\Exception $e) {
            Log::error('Admin\ScrapingSourceController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch scraping sources'], 500);
        }
    }
 
    public function store(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => 'required|string',
                'url' => 'required|url',
                'type' => 'required|in:job,travel',
                'frequency' => 'required|string', // daily, weekly, etc.
                'is_active' => 'boolean',
                'config' => 'nullable|array',
            ]);
 
            $source = ScrapingSource::create($data);
            return response()->json(['data' => $source, 'message' => 'Scraping source created successfully'], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Admin\ScrapingSourceController@store failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create scraping source'], 500);
        }
    }
 
    public function show(ScrapingSource $scrapingSource)
    {
        try {
            return response()->json(['data' => $scrapingSource]);
        } catch (\Exception $e) {
            Log::error('Admin\ScrapingSourceController@show failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch scraping source'], 500);
        }
    }
 
    public function update(Request $request, ScrapingSource $scrapingSource)
    {
        try {
            $data = $request->validate([
                'name' => 'string',
                'url' => 'url',
                'type' => 'in:job,travel',
                'frequency' => 'string',
                'is_active' => 'boolean',
                'config' => 'nullable|array',
            ]);
 
            $scrapingSource->update($data);
            return response()->json(['data' => $scrapingSource, 'message' => 'Scraping source updated successfully']);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Admin\ScrapingSourceController@update failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to update scraping source'], 500);
        }
    }
 
    public function destroy(ScrapingSource $scrapingSource)
    {
        try {
            $scrapingSource->delete();
            return response()->json(['message' => 'Scraping source deleted successfully']);
        } catch (\Exception $e) {
            Log::error('Admin\ScrapingSourceController@destroy failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete scraping source'], 500);
        }
    }
 
    public function getSessions(Request $request)
    {
        try {
            $query = ScrapingSession::whereIn('status', ['pending', 'running', 'failed', 'completed']);
     
            if ($type = $request->query('type')) {
                $query->where('type', $type);
            }
     
            return response()->json([
                'sessions' => $query->latest()
                    ->limit(10)
                    ->get()
            ]);
        } catch (\Exception $e) {
            Log::error('Admin\ScrapingSourceController@getSessions failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch sessions'], 500);
        }
    }
 
    /**
     * Trigger a new scrape for multiple targets.
     */
    public function trigger(Request $request)
    {
        try {
            $data = $request->validate([
                'ids' => 'nullable|array',
                'ids.*' => 'exists:scraping_sources,id',
                'custom_url' => 'nullable|url',
                'user_agent' => 'nullable|string',
                'extra_headers' => 'nullable|array',
                'proxy' => 'nullable|string',
                'http_version' => 'nullable|string|in:1.1,2.0',
                'type' => 'nullable|string|in:job,travel',
            ]);
 
            $targets = [];
            $inferredType = $data['type'] ?? 'job';
 
            if (!empty($data['ids'])) {
                $sources = ScrapingSource::whereIn('id', $data['ids'])->get();
                foreach ($sources as $source) {
                    $targets[] = [
                        'id' => $source->id,
                        'url' => $source->url,
                        'config' => $source->config,
                    ];
                }
            }
 
            if (!empty($data['custom_url'])) {
                $targets[] = [
                    'id' => null,
                    'url' => $data['custom_url'],
                    'config' => [],
                ];
            }
 
            if (empty($targets)) {
                return response()->json(['error' => 'No targets specified for scraping'], 422);
            }
 
            $scraperService = app(ScraperService::class);
            
            $options = [];
            if (!empty($data['user_agent'])) $options['user_agent'] = $data['user_agent'];
            if (!empty($data['extra_headers'])) $options['extra_headers'] = $data['extra_headers'];
            if (!empty($data['proxy'])) $options['proxy'] = $data['proxy'];
            if (!empty($data['http_version'])) $options['http_version'] = $data['http_version'];
 
            // Create scraping session
            $session = ScrapingSession::create([
                'type' => $inferredType,
                'status' => 'running',
                'total_targets' => count($targets),
                'processed_targets' => 0
            ]);
 
            $options['session_id'] = $session->id;
 
            $success = $scraperService->triggerScrape($targets, $options);
 
            if ($success) {
                return response()->json([
                    'message' => 'Scraper triggered successfully',
                    'session' => $session
                ]);
            }
 
            $session->update(['status' => 'failed', 'completed_at' => now()]);
            return response()->json(['error' => 'Failed to trigger scraper'], 500);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Admin\ScrapingSourceController@trigger failed: ' . $e->getMessage());
            if (isset($session)) {
                $session->update(['status' => 'failed', 'completed_at' => now()]);
            }
            return response()->json(['error' => 'Error triggering scrape'], 500);
        }
    }
 
    public function destroySession($id)
    {
        try {
            $session = ScrapingSession::findOrFail($id);
            $session->delete();
            return response()->json(['message' => 'Session deleted successfully']);
        } catch (\Exception $e) {
            Log::error('Admin\ScrapingSourceController@destroySession failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete session'], 500);
        }
    }
}
