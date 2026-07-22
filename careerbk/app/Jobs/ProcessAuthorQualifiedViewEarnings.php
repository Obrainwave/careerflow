<?php

namespace App\Jobs;

use App\Models\Author;
use App\Models\AuthorQualifiedView;
use App\Models\ContentSubmission;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ProcessAuthorQualifiedViewEarnings implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function handle()
    {
        try {
            $unprocessedViews = AuthorQualifiedView::where('is_qualified', true)
                ->whereNull('earnings_processed_at')
                ->where('is_flagged', false)
                ->get();

            if ($unprocessedViews->isEmpty()) {
                return;
            }

            // Group by author_id and blog_post_id
            $groupedViews = $unprocessedViews->groupBy(function ($view) {
                return $view->author_id . '-' . $view->blog_post_id;
            });

            $totalAuthorsProcessed = 0;
            $totalAmountCredited = 0;

            foreach ($groupedViews as $key => $views) {
                $firstView = $views->first();
                $authorId = $firstView->author_id;
                $blogPostId = $firstView->blog_post_id;
                $viewCount = $views->count();

                $batches = floor($viewCount / 100);

                if ($batches < 1) {
                    continue;
                }

                $submission = ContentSubmission::with('topic')->where('blog_post_id', $blogPostId)->first();
                if (!$submission || !$submission->topic) {
                    Log::warning("Earnings job: No topic found for blog_post_id {$blogPostId}.");
                    continue;
                }

                $author = Author::with('wallet')->find($authorId);
                if (!$author || !$author->wallet) {
                    Log::warning("Earnings job: No wallet found for author_id {$authorId}.");
                    continue;
                }

                $earningAmount = $batches * $submission->topic->views_amount_per_100;
                $viewsToProcess = $batches * 100;

                DB::beginTransaction();

                try {
                    $author->wallet->credit(
                        (float) $earningAmount,
                        'view_earnings',
                        "View earnings: {$viewsToProcess} qualified views",
                        null
                    );

                    // Mark exactly $viewsToProcess records as processed
                    // orderBy('id') ensures we mark the oldest ones first safely
                    $viewsIdsToUpdate = $views->sortBy('id')->take($viewsToProcess)->pluck('id');
                    AuthorQualifiedView::whereIn('id', $viewsIdsToUpdate)->update([
                        'earnings_processed_at' => now()
                    ]);

                    DB::commit();

                    $totalAuthorsProcessed++;
                    $totalAmountCredited += $earningAmount;
                } catch (\Exception $e) {
                    DB::rollBack();
                    Log::error("Earnings job: Failed to process group {$key}. Error: " . $e->getMessage());
                }
            }

            Log::info("ProcessAuthorQualifiedViewEarnings completed. Authors processed: {$totalAuthorsProcessed}, Total amount credited: {$totalAmountCredited}");
        } catch (\Exception $e) {
            Log::error('ProcessAuthorQualifiedViewEarnings failed: ' . $e->getMessage());
        }
    }
}
