<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ImportLocations extends Command
{
    protected $signature = 'locations:import {--file= : Path to SQL file (default: database/locations_seed.sql)}';
    protected $description = 'Import countries, states and cities from SQL seed file';

    public function handle()
    {
        $file = $this->option('file') ?? database_path('locations_seed.sql');

        if (!file_exists($file)) {
            $this->error("SQL file not found: {$file}");
            $this->info('Run database/extract_locations.sh first to generate the seed file.');
            return Command::FAILURE;
        }

        // Safety check to prevent accidental overwriting
        if (DB::table('countries')->exists()) {
            $this->warn('The locations tables are already populated.');
            if (!$this->confirm('Do you want to proceed anyway? This may cause duplicate key errors if the SQL file contains identical IDs.')) {
                $this->info('Import cancelled.');
                return Command::SUCCESS;
            }
        }

        $this->info("Importing locations from: {$file}");
        $this->info('This may take a few minutes for large datasets...');

        try {
            $sql = file_get_contents($file);
            
            // Execute the raw SQL using Laravel's PDO connection
            DB::unprepared($sql);

            // Show summary counts
            $countries = DB::table('countries')->count();
            $states    = DB::table('states')->count();
            $cities    = DB::table('cities')->count();

            $this->newLine();
            $this->info('Import complete!');
            $this->table(['Table', 'Rows Imported'], [
                ['countries', number_format($countries)],
                ['states',    number_format($states)],
                ['cities',    number_format($cities)],
            ]);

            return Command::SUCCESS;
        } catch (\Exception $e) {
            $this->error('Import failed: ' . $e->getMessage());
            Log::error('ImportLocations failed: ' . $e->getMessage());
            return Command::FAILURE;
        }
    }
}
