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
                        $tempPath = null;
                        $fullPath = null;
                        
                        if ($isLocal) {
                            $relativePath = str_replace('/storage/', '', $imageStr);
                            $fullPath = storage_path('app/public/' . ltrim($relativePath, '/'));
                        } else {
                            if (str_contains($imageStr, '/storage/')) {
                                $relativePath = substr($imageStr, strpos($imageStr, '/storage/') + 9);
                                $fullPath = storage_path('app/public/' . ltrim($relativePath, '/'));
                            } else {
                                $tempPath = storage_path('app/public/temp_fb_' . uniqid() . '.jpg');
                                try {
                                    $imgResponse = Http::timeout(15)->get($imageStr);
                                    if ($imgResponse->successful()) {
                                        file_put_contents($tempPath, $imgResponse->body());
                                        $fullPath = $tempPath;
                                    }
                                } catch (\Exception $e) {
                                    // ignore, fullPath remains null
                                }
                            }
                        }
                        
                        if ($fullPath && is_file($fullPath) && filesize($fullPath) > 0) {
                            $mime = mime_content_type($fullPath);
                            if ($mime && str_starts_with($mime, 'image/')) {
                                $response = Http::attach(
                                    'source', fopen($fullPath, 'r'), basename($fullPath)
                                )->post("https://graph.facebook.com/v19.0/{$platformData['page_id']}/photos", $postData);
                            } else {
                                $response = Http::post("https://graph.facebook.com/v19.0/{$platformData['page_id']}/feed", $postData);
                            }
                        } else {
                            if (filter_var($imageStr, FILTER_VALIDATE_URL)) {
                                $postData['url'] = $imageStr;
                                $response = Http::post("https://graph.facebook.com/v19.0/{$platformData['page_id']}/photos", $postData);
                            } else {
                                $response = Http::post("https://graph.facebook.com/v19.0/{$platformData['page_id']}/feed", $postData);
                            }
                        }
                        
                        if ($tempPath && file_exists($tempPath)) {
                            @unlink($tempPath);
                        }
                    } else {
                        $response = Http::post("https://graph.facebook.com/v19.0/{$platformData['page_id']}/feed", $postData);
                    }

                    if ($response->failed()) {
                        throw new \Exception("Facebook API Error: " . json_encode($response->json()));
                    }
                } elseif ($platform === 'linkedin') {
                    $account = SocialAccount::where('platform', 'linkedin')->first();
                    if (!$account || !$account->access_token) {
                        throw new \Exception("LinkedIn Access Token not found.");
                    }
                    $liToken = $account->access_token;
                    
                    $postUrl = $this->getPostUrl();
                    $message = $this->socialPost->content;
                    if ($postUrl) {
                        $message .= "\n\nRead more: " . $postUrl;
                    }

                    $postData = [
                        'author' => $platformData['page_id'],
                        'lifecycleState' => 'PUBLISHED',
                        'specificContent' => [
                            'com.linkedin.ugc.ShareContent' => [
                                'shareCommentary' => [
                                    'text' => $message,
                                ],
                                'shareMediaCategory' => 'NONE'
                            ]
                        ],
                        'visibility' => [
                            'com.linkedin.ugc.MemberNetworkVisibility' => 'PUBLIC'
                        ]
                    ];

                    if ($this->socialPost->image) {
                        $imageStr = $this->socialPost->image;
                        $isLocal = str_starts_with($imageStr, '/storage/');
                        $tempPath = null;
                        $fullPath = null;
                        
                        if ($isLocal) {
                            $relativePath = str_replace('/storage/', '', $imageStr);
                            $fullPath = storage_path('app/public/' . ltrim($relativePath, '/'));
                        } else {
                            if (str_contains($imageStr, '/storage/')) {
                                $relativePath = substr($imageStr, strpos($imageStr, '/storage/') + 9);
                                $fullPath = storage_path('app/public/' . ltrim($relativePath, '/'));
                            } else {
                                $tempPath = storage_path('app/public/temp_li_' . uniqid() . '.jpg');
                                try {
                                    $imgResponse = Http::timeout(15)->get($imageStr);
                                    if ($imgResponse->successful()) {
                                        file_put_contents($tempPath, $imgResponse->body());
                                        $fullPath = $tempPath;
                                    }
                                } catch (\Exception $e) {
                                    // ignore, fullPath remains null
                                }
                            }
                        }
                        
                        if ($fullPath && is_file($fullPath) && filesize($fullPath) > 0) {
                            $mime = mime_content_type($fullPath);
                            if ($mime && str_starts_with($mime, 'image/')) {
                            // Step 1: Register Upload
                            $registerData = [
                                'registerUploadRequest' => [
                                    'recipes' => ['urn:li:digitalmediaRecipe:feedshare-image'],
                                    'owner' => $platformData['page_id'],
                                    'serviceRelationships' => [
                                        [
                                            'relationshipType' => 'OWNER',
                                            'identifier' => 'urn:li:userGeneratedContent'
                                        ]
                                    ]
                                ]
                            ];
                            
                            $regResponse = Http::withHeaders([
                                'Authorization' => 'Bearer ' . $liToken,
                                'LinkedIn-Version' => '202312'
                            ])->post('https://api.linkedin.com/v2/assets?action=registerUpload', $registerData);

                            if ($regResponse->failed()) {
                                throw new \Exception("LinkedIn Register Upload Error: " . json_encode($regResponse->json()));
                            }

                            $uploadUrl = $regResponse->json()['value']['uploadMechanism']['com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest']['uploadUrl'];
                            $assetUrn = $regResponse->json()['value']['asset'];

                            // Step 2: Upload Binary
                            $uploadResponse = Http::withHeaders([
                                'Authorization' => 'Bearer ' . $liToken,
                                'Content-Type' => mime_content_type($fullPath) ?: 'application/octet-stream'
                            ])->withBody(file_get_contents($fullPath), mime_content_type($fullPath) ?: 'application/octet-stream')->put($uploadUrl);

                            if ($uploadResponse->failed()) {
                                throw new \Exception("LinkedIn Upload Binary Error: " . $uploadResponse->body());
                            }

                            // Step 3: Update PostData to include Image Asset
                            $postData['specificContent']['com.linkedin.ugc.ShareContent']['shareMediaCategory'] = 'IMAGE';
                            $postData['specificContent']['com.linkedin.ugc.ShareContent']['media'] = [
                                [
                                    'status' => 'READY',
                                    'description' => ['text' => 'Attached Image'],
                                    'media' => $assetUrn,
                                    'title' => ['text' => 'Image']
                                ]
                            ];
                            
                            }
                            
                            if ($tempPath && file_exists($tempPath)) {
                                @unlink($tempPath);
                            }
                        }
                    }

                    $response = Http::withHeaders([
                        'Authorization' => 'Bearer ' . $liToken,
                        'LinkedIn-Version' => '202312'
                    ])->post('https://api.linkedin.com/v2/ugcPosts', $postData);

                    if ($response->failed()) {
                        throw new \Exception("LinkedIn API Error: " . json_encode($response->json()));
                    }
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
