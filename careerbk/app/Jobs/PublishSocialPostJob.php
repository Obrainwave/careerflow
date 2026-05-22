<?php

namespace App\Jobs;

use App\Models\SocialPost;
use App\Models\SocialAccount;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class PublishSocialPostJob implements ShouldQueue {
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $socialPost;

    public function __construct(SocialPost $socialPost) {
        $this->socialPost = $socialPost;
    }

    private function getPostUrl() {
        $entity = $this->socialPost->entity;
        if (!$entity || !$entity->slug) return null;
        
        $frontendUrl = env('FRONTEND_URL', 'https://zuqolab.com');
        $type = $this->socialPost->entity_type;
        
        if ($type === 'App\Models\BlogPost') {
            return rtrim($frontendUrl, '/') . '/blog/' . $entity->slug;
        } elseif ($type === 'App\Models\JobPosting') {
            return rtrim($frontendUrl, '/') . '/jobs/' . $entity->slug;
        } elseif ($type === 'App\Models\Destination') {
            return rtrim($frontendUrl, '/') . '/travel/' . $entity->slug;
        }
        
        return null;
    }

    public function handle(): void {
        try {
            $platforms = $this->socialPost->platforms;
            
            foreach ($platforms as $platformData) {
                $platform = $platformData['platform'];
                
                if ($platform === 'facebook') {
                    $account = SocialAccount::where('platform', 'facebook')->first();
                    $pageAccessToken = null;

                    if ($account && $account->pages_data) {
                        foreach ($account->pages_data as $page) {
                            if ($page['id'] === $platformData['page_id']) {
                                $pageAccessToken = $page['access_token'];
                                break;
                            }
                        }
                    }

                    if (!$pageAccessToken) {
                        throw new \Exception("Page Access Token not found for Facebook page ID: {$platformData['page_id']}");
                    }
                    
                    $postUrl = $this->getPostUrl();
                    $message = $this->socialPost->content;
                    
                    if ($postUrl) {
                        $message .= "\n\nRead more: " . $postUrl;
                    }

                    // Step 6: Post to Page
                    $postData = [
                        'message' => $message,
                        'access_token' => $pageAccessToken,
                    ];

                    if ($this->socialPost->image) {
                        $imageStr = $this->socialPost->image;
                        $isLocal = str_starts_with($imageStr, '/storage/');
                        
                        if ($isLocal) {
                            $relativePath = str_replace('/storage/', '', $imageStr);
                            $fullPath = storage_path('app/public/' . ltrim($relativePath, '/'));
                            
                            if (file_exists($fullPath)) {
                                $response = Http::attach(
                                    'source', file_get_contents($fullPath), basename($fullPath)
                                )->post("https://graph.facebook.com/v19.0/{$platformData['page_id']}/photos", $postData);
                            } else {
                                $postData['url'] = url($imageStr);
                                $response = Http::post("https://graph.facebook.com/v19.0/{$platformData['page_id']}/photos", $postData);
                            }
                        } else {
                            // S3 or external URL
                            $postData['url'] = $imageStr;
                            $response = Http::post("https://graph.facebook.com/v19.0/{$platformData['page_id']}/photos", $postData);
                        }
                    } else {
                        $response = Http::post("https://graph.facebook.com/v19.0/{$platformData['page_id']}/feed", $postData);
                    }

                    if ($response->failed()) {
                        throw new \Exception("Facebook API Error: " . json_encode($response->json()));
                    }
                } elseif ($platform === 'linkedin') {
                    // LinkedIn API logic placeholder
                } elseif ($platform === 'twitter') {
                    // X (Twitter) API logic placeholder
                } elseif ($platform === 'instagram') {
                    // Instagram API logic placeholder
                }
            }
            
            $this->socialPost->update(['status' => 'posted']);
        } catch (\Exception $e) {
            Log::error('Social Post Failed: ' . $e->getMessage());
            $this->socialPost->update(['status' => 'failed', 'error_message' => $e->getMessage()]);
            throw $e;
        }
    }
}
