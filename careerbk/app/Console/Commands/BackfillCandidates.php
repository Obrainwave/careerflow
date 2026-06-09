<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\User;
use App\Models\Candidate;

class BackfillCandidates extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'candidates:backfill';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Backfills candidate records for all existing users with role = candidate';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        // Find all users with account = 1 (candidate) that don't have a Candidate record yet
        $users = User::where('account', 1)
            ->whereDoesntHave('candidate')
            ->get();

        $count = 0;
        foreach ($users as $user) {
            Candidate::create([
                'user_id' => $user->id,
                'company_id' => null, // System candidates
            ]);
            $count++;
        }

        $this->info("Successfully backfilled {$count} candidate records.");
    }
}
