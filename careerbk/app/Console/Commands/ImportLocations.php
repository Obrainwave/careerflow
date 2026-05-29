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
            $config   = config('database.connections.pgsql');
            $host     = $config['host'] ?? '127.0.0.1';
            $port     = $config['port'] ?? 5432;
            $database = $config['database'];
            $username = $config['username'];
            $password = $config['password'];

            $escapedFile = escapeshellarg($file);
            $cmd = "PGPASSWORD={$password} psql -h {$host} -p {$port} -U {$username} -d {$database} -f {$escapedFile} 2>&1";

            $output   = [];
            $exitCode = 0;
            exec($cmd, $output, $exitCode);

            if ($exitCode !== 0) {
                $this->error('psql import failed:');
                foreach ($output as $line) {
                    $this->line($line);
                }
                return Command::FAILURE;
            }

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
