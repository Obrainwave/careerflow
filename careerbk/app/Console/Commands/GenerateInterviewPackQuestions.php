<?php

namespace App\Console\Commands;

use App\Models\InterviewPack;
use App\Services\AiService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class GenerateInterviewPackQuestions extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'interview-packs:generate-questions';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Generate AI questions for the 5 interview packs with the fewest questions';

    /**
     * Execute the console command.
     */
    public function handle(AiService $aiService)
    {
        $this->info('Starting automated interview pack question generation...');

        // Get the 5 published packs with the fewest active questions
        $packs = InterviewPack::where('is_published', true)
            ->withCount('questions')
            ->orderBy('questions_count', 'asc')
            ->take(5)
            ->get();

        if ($packs->isEmpty()) {
            $this->info('No published interview packs found.');
            return;
        }

        $generatedCount = 0;

        foreach ($packs as $pack) {
            $this->info("Generating questions for pack: {$pack->title} (Current questions: {$pack->questions_count})");

            try {
                // Generate exactly 2 questions per pack on each scheduled run
                $questions = $aiService->generateQuestionsForPack($pack, 2);

                if (empty($questions)) {
                    $this->warn("No questions generated for pack: {$pack->title}");
                    continue;
                }

                $maxSortOrder = $pack->questions()->max('sort_order') ?? 0;

                foreach ($questions as $qData) {
                    $maxSortOrder++;
                    $pack->questions()->create([
                        'question' => $qData['question'],
                        'expected_response' => $qData['expected_response'],
                        'explanation' => $qData['explanation'] ?? '',
                        'sort_order' => $maxSortOrder,
                        'is_active' => true,
                    ]);
                    $generatedCount++;
                }

                $this->info("Successfully generated " . count($questions) . " questions for pack: {$pack->title}");

            } catch (\Exception $e) {
                Log::error("Failed to generate questions for pack {$pack->id}: " . $e->getMessage());
                $this->error("Failed for pack: {$pack->title} - " . $e->getMessage());
            }
        }

        $this->info("Finished generating {$generatedCount} total questions.");
    }
}
