<?php

namespace App\Console\Commands;

use App\Models\SocialPost;
use App\Jobs\PublishSocialPostJob;
use Illuminate\Console\Command;
use Carbon\Carbon;

class ProcessScheduledSocialPosts extends Command {
    protected $signature = 'social:process-scheduled';
    protected $description = 'Process and dispatch scheduled social posts';

    public function handle(): void {
        $posts = SocialPost::where('status', 'pending')
            ->whereNotNull('scheduled_at')
            ->where('scheduled_at', '<=', Carbon::now())
            ->get();

        foreach ($posts as $post) {
            PublishSocialPostJob::dispatch($post);
            $post->update(['status' => 'processing']);
        }
        
        $this->info("Processed {$posts->count()} scheduled social posts.");
    }
}
