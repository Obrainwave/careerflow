<?php

namespace App\Console\Commands;

use App\Models\BlogPost;
use App\Models\Category;
use App\Services\AiService;
use App\Services\GuardianService;
use App\Models\ScrapingSession;
use Illuminate\Console\Command;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Log;
use League\CommonMark\GithubFlavoredMarkdownConverter;

class IngestGuardianArticles extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'blog:ingest-guardian {--query=career : The search query} {--tag= : Optional Guardian tag} {--session-id= : Optional session ID for tracking}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Ingest articles from The Guardian and adapt them using AI';

    /**
     * Execute the console command.
     */
    public function handle(GuardianService $guardian, AiService $ai)
    {
        $sessionId = $this->option('session-id');
        $session = $sessionId ? ScrapingSession::find($sessionId) : null;

        $this->info("Fetching articles from The Guardian...");

        try {
            $response = $guardian->searchArticles([
                'q' => $this->option('query'),
                'tag' => $this->option('tag'),
            ]);

            if (!$response || empty($response['results'])) {
                $this->warn("No articles found.");
                if ($session) {
                    $session->update(['status' => 'completed', 'completed_at' => now()]);
                }
                return;
            }

            $results = $response['results'];
            $totalCount = count($results);
            
            if ($session) {
                $session->update(['total_targets' => $totalCount]);
            }

            $count = 0;

            // Ensure we have a default category
            $category = Category::where('type', 'blog')->first() ?? Category::first();

            foreach ($results as $article) {
                $webUrl = $article['webUrl'];
                $title = $article['webTitle'];
                $slug = Str::slug($title);

                // Check if already exists
                if (BlogPost::where('source_url', $webUrl)->orWhere('slug', $slug)->exists()) {
                    if ($session) {
                        $session->increment('processed_targets');
                    }
                    continue;
                }

                $this->line("Processing: {$title}");

                $fields = $article['fields'] ?? [];
                $body = $fields['body'] ?? '';
                $trailText = $fields['trailText'] ?? '';
                $thumbnail = $fields['thumbnail'] ?? null;

                // The Guardian API returns rich HTML. No markdown conversion is needed,
                // which otherwise strips HTML tags leaving the content completely empty.
                $htmlContent = $body;

                // Create the post
                BlogPost::create([
                    'category_id' => $category->id,
                    'title' => $title,
                    'slug' => $slug,
                    'source_url' => $webUrl,
                    'author_name' => 'The Guardian',
                    'content' => $htmlContent,
                    'excerpt' => strip_tags($trailText),
                    'image' => $thumbnail,
                    'metadata' => [
                        'original_body' => $body,
                        'thumbnail' => $thumbnail,
                        'guardian_id' => $article['id'],
                    ],
                    'source_type' => 'guardian',
                    'status' => 'draft',
                    'is_active' => false,
                ]);

                $count++;
                if ($session) {
                    $session->increment('processed_targets');
                }
                $this->info("Saved as draft: {$title}");
            }

            if ($session) {
                $session->update(['status' => 'completed', 'completed_at' => now()]);
            }

            $this->info("Successfully ingested {$count} articles.");
        } catch (\Exception $e) {
            $this->error("Ingestion failed: " . $e->getMessage());
            if ($session) {
                $session->update(['status' => 'failed', 'completed_at' => now()]);
            }
        }
    }
}
