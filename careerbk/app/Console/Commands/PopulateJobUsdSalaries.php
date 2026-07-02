<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use App\Models\JobPosting;

#[Signature('app:populate-job-usd-salaries')]
#[Description('Normalize existing job posting salaries to USD for filtering')]
class PopulateJobUsdSalaries extends Command
{
    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Starting USD salary normalization for job postings...');

        $count = 0;
        $currencyService = app(\App\Services\CurrencyService::class);

        JobPosting::chunk(100, function ($jobs) use (&$count, $currencyService) {
            foreach ($jobs as $job) {
                /** @var \App\Models\JobPosting $job */
                if ($job->salary_metadata) {
                    $meta = $job->salary_metadata;
                    $currency = $meta['currency'] ?? 'USD';
                    $min = $meta['min'] ?? null;
                    $max = $meta['max'] ?? null;

                    $meta['min_usd'] = $min !== null ? $currencyService->convertToUsd((float)$min, $currency) : null;
                    $meta['max_usd'] = $max !== null ? $currencyService->convertToUsd((float)$max, $currency) : null;

                    $job->salary_metadata = $meta;
                    $job->save();
                    $count++;
                }
            }
            $this->info("Normalized {$count} jobs...");
        });

        $this->info("Successfully normalized {$count} job postings!");
    }
}
