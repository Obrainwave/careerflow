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

class IngestGuardianArticles extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'blog:ingest-guardian
                            {--query=career : The search query}
                            {--tag= : Optional Guardian tag}
                            {--pages=3 : Number of pages to fetch (10 articles per page)}
                            {--from-date= : Only fetch articles published after this date (YYYY-MM-DD). Defaults to 30 days ago}
                            {--session-id= : Optional session ID for tracking}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Ingest articles from The Guardian and save them as drafts';

    /**
     * Execute the console command.
     */
    public function handle(GuardianService $guardian, AiService $ai)
    {
        $sessionId = $this->option('session-id');
        $session   = $sessionId ? ScrapingSession::find($sessionId) : null;

        $pages     = max(1, (int) $this->option('pages'));
        $fromDate  = $this->option('from-date') ?: now()->subDays(30)->toDateString();

        $this->info("Fetching articles from The Guardian (up to {$pages} page(s), from {$fromDate})...");

        $allResults   = [];
        $totalPages   = 0;

        // Collect articles across pages
        for ($page = 1; $page <= $pages; $page++) {
            $params = [
                'q'          => $this->option('query'),
                'from-date'  => $fromDate,
                'order-by'   => 'newest',
                'page'       => $page,
                'page-size'  => 10,
            ];

            if ($tag = $this->option('tag')) {
                $params['tag'] = $tag;
            }

            $response = $guardian->searchArticles($params);

            if (!$response || empty($response['results'])) {
                $this->warn("No results on page {$page}, stopping pagination.");
                break;
            }

            $allResults = array_merge($allResults, $response['results']);
            $totalPages = $response['pages'] ?? $page;

            $this->line("  Page {$page}/{$totalPages}: got " . count($response['results']) . " articles.");

            // Stop if we've reached the last available page
            if ($page >= $totalPages) {
                break;
            }
        }

        $totalCount = count($allResults);

        if ($totalCount === 0) {
            $this->warn('No articles found for the given query and date range.');
            if ($session) {
                $session->update(['status' => 'completed', 'completed_at' => now()]);
            }
            return;
        }

        $this->info("Found {$totalCount} articles total. Processing...");

        if ($session) {
            $session->update(['total_targets' => $totalCount]);
        }

        $saved      = 0;
        $duplicates = 0;
        $failed     = 0;

        // Ensure we have a default blog category
        $category = Category::where('type', 'blog')->first() ?? Category::first();

        foreach ($allResults as $article) {
            $webUrl = $article['webUrl'];
            $title  = $article['webTitle'];
            $slug   = Str::slug($title);

            // Skip duplicates
            if (BlogPost::where('source_url', $webUrl)->orWhere('slug', $slug)->exists()) {
                $this->line("  [SKIP] Already exists: {$title}");
                $duplicates++;
                if ($session) {
                    $session->increment('processed_targets');
                    $session->increment('duplicate_targets');
                }
                continue;
            }

            try {
                $this->line("  [SAVE] {$title}");

                $fields     = $article['fields'] ?? [];
                $body       = $fields['body'] ?? '';
                $trailText  = $fields['trailText'] ?? '';
                $thumbnail  = $fields['thumbnail'] ?? null;

                BlogPost::create([
                    'category_id' => $category->id,
                    'title'       => $title,
                    'slug'        => $slug,
                    'source_url'  => $webUrl,
                    'author_name' => 'The Guardian',
                    'content'     => $body,
                    'excerpt'     => strip_tags($trailText),
                    'image'       => $thumbnail,
                    'metadata'    => [
                        'original_body' => $body,
                        'thumbnail'     => $thumbnail,
                        'guardian_id'   => $article['id'],
                    ],
                    'source_type' => 'guardian',
                    'status'      => 'draft',
                    'is_active'   => false,
                ]);

                $saved++;
                if ($session) {
                    $session->increment('processed_targets');
                    $session->increment('successful_targets');
                }
            } catch (\Exception $e) {
                $this->error("  [FAIL] {$title}: " . $e->getMessage());
                Log::error('IngestGuardianArticles: failed to save article', [
                    'title' => $title,
                    'url'   => $webUrl,
                    'error' => $e->getMessage(),
                ]);
                $failed++;
                if ($session) {
                    $session->increment('processed_targets');
                    $session->increment('failed_targets');
                }
            }
        }

        if ($session) {
            $session->update(['status' => 'completed', 'completed_at' => now()]);
        }

        $this->info("Done. Saved: {$saved} | Duplicates skipped: {$duplicates} | Failed: {$failed}");
    }
}
