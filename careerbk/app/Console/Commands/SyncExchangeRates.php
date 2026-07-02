<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Models\Setting;
use App\Services\CurrencyService;

class SyncExchangeRates extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:sync-exchange-rates';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Fetch latest exchange rates from public API and update the settings table.';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Fetching latest exchange rates...');

        try {
            $response = Http::timeout(10)->get('https://open.er-api.com/v6/latest/USD');

            if ($response->successful()) {
                $rates = $response->json('rates');
                
                if (!empty($rates)) {
                    // Filter down to supported currencies to keep the JSON small
                    $supported = CurrencyService::SUPPORTED_CURRENCIES;
                    $filteredRates = [];
                    foreach ($supported as $currency) {
                        if (isset($rates[$currency])) {
                            $filteredRates[$currency] = (float) $rates[$currency];
                        }
                    }

                    // Update the setting
                    Setting::set('exchange_rates', json_encode($filteredRates), 'general', 'textarea');

                    $this->info('Exchange rates synced successfully.');
                    Log::info('Exchange rates synced successfully via cron.', ['rates_count' => count($filteredRates)]);
                    return Command::SUCCESS;
                }
            }

            $this->error('Failed to fetch valid rates from API.');
            Log::error('Exchange rates sync failed: Invalid or empty API response.', ['status' => $response->status()]);
            return Command::FAILURE;

        } catch (\Exception $e) {
            $this->error('Exchange rates sync failed: ' . $e->getMessage());
            Log::error('Exchange rates sync exception: ' . $e->getMessage());
            return Command::FAILURE;
        }
    }
}
