<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Stevebauman\Location\Facades\Location;

class ProcessPageViewLocation implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $pageViewId;
    public $ipAddress;

    /**
     * Create a new job instance.
     */
    public function __construct($pageViewId, $ipAddress)
    {
        $this->pageViewId = $pageViewId;
        $this->ipAddress = $ipAddress;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        if (!$this->ipAddress || $this->ipAddress === '127.0.0.1' || $this->ipAddress === '::1') {
            return;
        }

        try {
            $position = Location::get($this->ipAddress);
            
            if ($position) {
                DB::table('page_views')
                    ->where('id', $this->pageViewId)
                    ->update([
                        'country' => $position->countryName ?? null,
                        'state'   => $position->regionName ?? null,
                        'city'    => $position->cityName ?? null,
                    ]);
            }
        } catch (\Exception $e) {
            // Ignore failure, we just won't have location data
            \Log::critical('Failed to process page view location: ' . $e->getMessage());
        }
    }
}
