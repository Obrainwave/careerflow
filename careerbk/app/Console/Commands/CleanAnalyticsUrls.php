<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class CleanAnalyticsUrls extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'analytics:clean-urls';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Cleans up tracking parameters (like fbclid, utm_*) from old page view URLs so they group properly in analytics.';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Finding URLs to backfill data...');
        
        // Find all rows so we can re-calculate clean_url properly and backfill location
        $views = DB::table('page_views')->get();

        if ($views->isEmpty()) {
            $this->info('No URLs need backfilling!');
            return 0;
        }

        $this->info('Found ' . $views->count() . ' URLs to backfill. Processing...');

        $count = 0;
        $bar = $this->output->createProgressBar($views->count());

        foreach ($views as $view) {
            $updates = [];

            // 1. Always re-calculate clean_url to restore functional query params
            $cleanUrl = $view->url;
            if (str_contains($cleanUrl, '?')) {
                $parsedUrl = parse_url($cleanUrl);
                if (isset($parsedUrl['query'])) {
                    parse_str($parsedUrl['query'], $queryParams);
                    $trackingParams = ['fbclid', 'gclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', '_gl'];
                    foreach ($trackingParams as $param) {
                        unset($queryParams[$param]);
                    }
                    $cleanUrl = $parsedUrl['path'] ?? '/';
                    if (!empty($queryParams)) {
                        $cleanUrl .= '?' . http_build_query($queryParams);
                    }
                } else {
                    $cleanUrl = $parsedUrl['path'] ?? '/';
                }
            }
            
            $newCleanUrl = substr($cleanUrl, 0, 500);
            if ($view->clean_url !== $newCleanUrl) {
                $updates['clean_url'] = $newCleanUrl;
            }

            // 2. Backfill location if needed
            if (is_null($view->country) && $view->ip_address && $view->ip_address !== '127.0.0.1' && $view->ip_address !== '::1') {
                try {
                    $position = \Stevebauman\Location\Facades\Location::get($view->ip_address);
                    if ($position) {
                        $updates['country'] = $position->countryName ?? null;
                        $updates['state']   = $position->regionName ?? null;
                        $updates['city']    = $position->cityName ?? null;
                    } else {
                        // Set to 'Unknown' to avoid re-querying forever
                        $updates['country'] = 'Unknown';
                    }
                } catch (\Exception $e) {
                    $updates['country'] = 'Unknown';
                }
            }

            if (!empty($updates)) {
                DB::table('page_views')
                    ->where('id', $view->id)
                    ->update($updates);
                $count++;
            }
            
            $bar->advance();
        }

        $bar->finish();
        $this->newLine();
        $this->info("Successfully backfilled {$count} URLs!");
        
        return 0;
    }
}
