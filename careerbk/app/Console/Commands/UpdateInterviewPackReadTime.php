<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\InterviewPack;
use Illuminate\Support\Facades\Log;

class UpdateInterviewPackReadTime extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'interview-packs:update-read-time';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Updates the estimated read time for interview packs based on word count';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Starting update of interview pack read times...');
        
        $packs = InterviewPack::where('is_published', true)->with(['questions' => function ($q) {
            $q->where('is_active', true);
        }])->get();

        $updatedCount = 0;

        foreach ($packs as $pack) {
            $totalWords = 0;
            
            foreach ($pack->questions as $question) {
                // Count words in question, expected_response, and explanation
                $content = implode(' ', [
                    $question->question ?? '',
                    $question->expected_response ?? '',
                    $question->explanation ?? ''
                ]);
                
                // Remove extra whitespace and strip tags to get accurate word count
                $content = strip_tags($content);
                $wordCount = str_word_count($content);
                $totalWords += $wordCount;
            }

            // Assume 200 words per minute reading speed, at least 1 min
            $readTime = max(1, (int) ceil($totalWords / 200));

            // Only update if changed
            if ($pack->estimated_read_time !== $readTime) {
                $pack->update(['estimated_read_time' => $readTime]);
                $updatedCount++;
            }
        }

        $this->info("Successfully updated read times for {$updatedCount} interview packs.");
    }
}
