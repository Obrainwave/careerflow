<?php

namespace App\Services;

use App\Models\AuthorQualifiedView;
use App\Models\BlogPost;
use App\Models\User;
use Illuminate\Support\Facades\Mail;
use App\Mail\SuspiciousViewActivityAlert;

class AuthorViewSecurityService
{
    public function isSelfView(int $blogPostId, ?User $user): bool
    {
        if (!$user) {
            return false;
        }

        $blogPost = BlogPost::with('author')->find($blogPostId);
        if (!$blogPost || !$blogPost->author) {
            return false;
        }

        return (int)$blogPost->author->user_id === (int)$user->id;
    }

    public function checkManipulation(string $fingerprint, string $ip, int $blogPostId): ?string
    {
        $oneHourAgo = now()->subHour();

        // Velocity: > 5 view events across DIFFERENT posts in last 1 hour for same fingerprint
        $uniquePostsViewed = AuthorQualifiedView::where('visitor_fingerprint', $fingerprint)
            ->where('updated_at', '>=', $oneHourAgo)
            ->distinct('blog_post_id')
            ->count('blog_post_id');

        if ($uniquePostsViewed > 5) {
            $reason = 'velocity_fingerprint';
            $this->flagAndAlert($fingerprint, $ip, $reason, $blogPostId);
            return $reason;
        }

        // IP rate: > 20 total events in last 1 hour for same IP
        $totalIpEvents = AuthorQualifiedView::where('visitor_ip', $ip)
            ->where('updated_at', '>=', $oneHourAgo)
            ->count();

        if ($totalIpEvents > 20) {
            $reason = 'velocity_ip';
            $this->flagAndAlert($fingerprint, $ip, $reason, $blogPostId);
            return $reason;
        }

        return null;
    }

    public function isWithin24HourWindow(string $fingerprint, int $blogPostId): bool
    {
        $twentyFourHoursAgo = now()->subHours(24);

        return AuthorQualifiedView::where('visitor_fingerprint', $fingerprint)
            ->where('blog_post_id', $blogPostId)
            ->where('is_qualified', true)
            ->where('qualified_at', '>=', $twentyFourHoursAgo)
            ->exists();
    }

    protected function flagAndAlert(string $fingerprint, string $ip, string $reason, int $blogPostId): void
    {
        $adminEmail = config('mail.admin_address', 'admin@careerflow.test');
        Mail::to($adminEmail)->send(new SuspiciousViewActivityAlert([
            'fingerprint' => $fingerprint,
            'ip' => $ip,
            'reason' => $reason,
            'blog_post_id' => $blogPostId,
        ]));
    }
}
