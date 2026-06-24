<?php

namespace App\Services;

use App\Models\AiProvider;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AiService
{
    /**
     * Rewrite content using active text providers with failover logic.
     */
    public function rewriteContent(string $content, ?string $customPrompt = null)
    {
        /** @var \Illuminate\Database\Eloquent\Collection<int, AiProvider> $providers */
        $providers = AiProvider::active()->byType('text')->get();
        
        // Strip tags and trim to reduce token count (Crucial for long articles)
        $cleanContent = strip_tags($content);
        $cleanContent = trim(mb_substr($cleanContent, 0, 30000)); // Safety truncation
        
        Log::info('AiService@rewriteContent clean content length: ' . strlen($cleanContent));
        
        $prompt = $customPrompt ? "Instruction: {$customPrompt}\n\nContent to process:\n{$cleanContent}" : $cleanContent;

        foreach ($providers as $provider) {
            /** @var AiProvider $provider */
            try {

                $response = $this->callProvider($provider, $prompt);
                
                Log::info("AI Provider {$provider->name} response length: " . ($response ? strlen($response) : 'null'));
                if ($response) {
                    Log::info("AI Provider {$provider->name} response snippet: " . mb_substr($response, 0, 100));
                    return $response;
                }
            } catch (\Exception $e) {
                Log::warning("AI Provider {$provider->name} failed: " . $e->getMessage());
                continue; // Move to next provider
            }
        }

        Log::error("All AI text providers failed for content rewriting.");
        return null;
    }

    /**
     * Generate embeddings using the active embedding provider (primarily Zuqo AI).
     */
    public function generateEmbedding(string $content)
    {
        $provider = AiProvider::active()->byType('embedding')->first();

        if (!$provider) {
            Log::error("No active embedding provider found.");
            return null;
        }

        try {
            return $this->callEmbeddingProvider($provider, $content);
        } catch (\Exception $e) {
            Log::error("Embedding generation failed: " . $e->getMessage());
            return null;
        }
    }

    /**
     * Extract structured job details from raw scraped content.
     */
    public function extractJobDetails(string $content, array $categories = [])
    {
        $providers = AiProvider::active()->byType('text')->get();

        if ($providers->isEmpty()) {
            Log::warning("No active AI text providers found for job extraction. Using fallback parsing.");
            return $this->fallbackExtraction($content);
        }

        foreach ($providers as $provider) {
            /** @var AiProvider $provider */
            try {
                $categoriesList = empty($categories) ? 'None provided.' : implode(', ', array_column($categories, 'name'));

                $prompt = "You are a professional job board data extractor. The text below was scraped from a job listing/search page. It has this structure:
1. Visible page text: job titles, company names, locations, salary figures, job type labels.
2. '--- JOB CARD LINKS (use these for job urls) ---': job-card-specific links extracted from the page. Format: [Job Title or Card Text](https://full-absolute-url). PRIORITISE these for the 'url' field.
3. '--- ALL LINKS ON PAGE ---': every link on the page as fallback.

Your task: Extract ALL individual job postings and return ONLY a valid JSON ARRAY of objects.

Each object MUST have these EXACT keys:
- title: (string) The job title.
- company_name: (string) The hiring company name. Use 'Anonymous Employer' if hidden.
- category_name: (string) Find the most suitable category for this job from these existing categories: [{$categoriesList}]. If none are a good match, suggest a new concise category name (e.g. 'Software Engineering', 'Marketing').
- location: (string) City, state, country, or 'Remote'.
- description: (string) A cleaned-up summary. It may be brief on listing pages — that is fine.
- type: (string) One of: Full-time, Part-time, Contract, Freelance, Internship. Default 'Full-time'.
- salary: (object) Keys: min (number or null), max (number or null), currency (string or null e.g. 'NGN','USD'), period (string or null e.g. 'monthly','annual'). Parse any visible salary/pay range near this job. CRITICAL: For currency, map symbols to 3-letter codes (e.g. ₦ = NGN, $ = USD, £ = GBP, € = EUR). If no salary info, use {\"min\": null, \"max\": null, \"currency\": null, \"period\": null}.
- url: (string or null) CRITICAL: Find the link in '--- JOB CARD LINKS ---' or '--- ALL LINKS ON PAGE ---' whose link text best matches this job's title. Return the FULL absolute URL (starts with https://). NEVER return a listing/search/browse/category page URL — only individual job detail page URLs. Return null if no match found.

RULES:
- Output ONLY the raw JSON array — no markdown fences, no preamble.
- Each job must reference its OWN unique detail URL, not the search page URL.
- Salary numbers should be raw integers/floats, not strings (e.g. 150000 not '150,000').

Scraped content:
{$content}";

                $response = $this->callProvider($provider, $prompt, true);

                Log::info("AI extractJobDetails raw response snippet: " . mb_substr((string) $response, 0, 800));

                if ($response) {
                    $cleaned = preg_replace('/^```json\s*|\s*```$/s', '', trim($response));
                    $data = json_decode($cleaned, true);

                    if (json_last_error() !== JSON_ERROR_NONE) {
                        Log::warning("AI job extraction JSON parse error: " . json_last_error_msg() . " | Raw: " . mb_substr($cleaned, 0, 300));
                    }

                    // Handle case where AI returns an object with a nested array (e.g., {"jobs": [...]})
                    if ($data && is_array($data) && !isset($data[0])) {
                        $firstKey = array_key_first($data);
                        if (is_array($data[$firstKey])) {
                            $data = $data[$firstKey];
                        } else {
                            $data = [$data]; // Wrap single object
                        }
                    }

                    if ($data && is_array($data)) {
                        $normalizedJobs = [];
                        foreach ($data as $job) {
                            if (!is_array($job)) continue;
                            $normalized = [];
                            foreach ($job as $key => $value) {
                                $normalized[strtolower($key)] = is_string($value) ? trim($value) : $value;
                            }
                            $normalizedJobs[] = $normalized;
                        }
                        Log::info("AI extractJobDetails parsed " . count($normalizedJobs) . " jobs. First job sample: " . json_encode(array_slice($normalizedJobs[0] ?? [], 0, 3)));
                        return $normalizedJobs;
                    }
                }
            } catch (\Exception $e) {
                Log::warning("AI Provider {$provider->name} job extraction failed: " . $e->getMessage());
                continue;
            }
        }

        return $this->fallbackExtraction($content);
    }

    /**
     * Extract structured travel destination details.
     */
    public function extractDestinationDetails(string $content)
    {
        $providers = AiProvider::active()->byType('text')->get();

        if ($providers->isEmpty()) {
            return $this->fallbackDestinationExtraction($content);
        }

        foreach ($providers as $provider) {
            /** @var AiProvider $provider */
            try {

                $prompt = "You are a travel data expert. Extract digital nomad hub details from the provided text and return ONLY a valid JSON object with these EXACT keys:
                - name (the city or hub name)
                - country
                - description (cleaned up markdown)
                - cost_of_living (e.g. \"$1,500/mo\")
                - internet_speed (e.g. \"100 Mbps\")
                
                Text to process:
                {$content}";

                $response = $this->callProvider($provider, $prompt, true);
                
                if ($response) {
                    $response = preg_replace('/```json\s*|\s*```/', '', $response);
                    $data = json_decode($response, true);
                    if ($data && is_array($data)) {
                        $normalized = [];
                        foreach ($data as $key => $value) {
                            $normalized[strtolower($key)] = $value;
                        }
                        return $normalized;
                    }
                }
            } catch (\Exception $e) {
                Log::warning("AI Provider {$provider->name} travel extraction failed: " . $e->getMessage());
                continue;
            }
        }

        return $this->fallbackDestinationExtraction($content);
    }

    /**
     * Basic fallback extraction using regex/string manipulation when AI fails.
     */
    protected function fallbackExtraction(string $content)
    {
        return [[
            'title' => 'Unknown Job Title',
            'company_name' => 'Unknown Company',
            'category_name' => 'General Jobs',
            'location' => 'Remote / Not Specified',
            'description' => $content,
            'type' => 'Full-time',
            'salary_range' => null,
            'url' => null
        ]];
    }

    /**
     * Fallback for destination extraction.
     */
    protected function fallbackDestinationExtraction(string $content)
    {
        return [
            'name' => 'Unknown Destination',
            'country' => 'International',
            'description' => $content,
            'cost_of_living' => 'N/A',
            'internet_speed' => 'N/A'
        ];
    }


    /**
     * Extract company contact details (name, email, phone, address, website)
     * from structured search result text. ONE call per page for economy.
     */
    public function extractCompanyContacts(string $text, string $keyword = ''): array
    {
        $providers = AiProvider::active()->byType('text')->get();

        if ($providers->isEmpty()) {
            Log::warning('AiService@extractCompanyContacts: No active text providers.');
            return [];
        }

        // Cap to 8000 chars to keep costs low
        $text = trim(mb_substr($text, 0, 8000));
        if (empty($text)) return [];

        $prompt = "You are a business contact data extractor. The text below contains search results for: \"{$keyword}\".\n\nExtract every company contact you can find. Return ONLY a valid JSON array of objects.\n\nEach object MUST have these EXACT keys (use null if not found):\n- name    (string) Company or business name\n- email   (string or null) Contact email address\n- phone   (string or null) Contact phone number\n- address (string or null) Physical address\n- website (string or null) Company website URL\n\nRULES:\n- Output ONLY the raw JSON array — no markdown, no explanation.\n- If no contacts found, return: []\n- Never invent data. Only use what is explicitly in the text.\n\nText:\n{$text}";

        foreach ($providers as $provider) {
            try {
                $response = $this->callProvider($provider, $prompt, true);
                if (!$response) continue;

                $cleaned = preg_replace('/^```json\s*|\s*```$/s', '', trim($response));
                $data = json_decode($cleaned, true);

                // Handle {companies:[...]} wrapper
                if ($data && is_array($data) && !isset($data[0])) {
                    $first = array_key_first($data);
                    $data = is_array($data[$first]) ? $data[$first] : [$data];
                }

                if ($data && is_array($data)) {
                    $out = [];
                    foreach ($data as $item) {
                        if (!is_array($item)) continue;
                        $out[] = [
                            'name'    => $item['name']    ?? null,
                            'email'   => $item['email']   ?? null,
                            'phone'   => $item['phone']   ?? null,
                            'address' => $item['address'] ?? null,
                            'website' => $item['website'] ?? null,
                        ];
                    }
                    Log::info('AiService@extractCompanyContacts extracted ' . count($out) . ' contacts.');
                    return $out;
                }
            } catch (\Exception $e) {
                Log::warning("AiService@extractCompanyContacts provider {$provider->name} failed: " . $e->getMessage());
                continue;
            }
        }

        Log::error('AiService@extractCompanyContacts: All providers failed.');
        return [];
    }

    /**
     * Expose a generic way to call a provider directly (e.g. for generating JSON questions)
     */
    public function generateQuestions(AiProvider $provider, string $prompt)
    {
        try {
            $response = $this->callProvider($provider, $prompt, true);
            if ($response) {
                return $response;
            }
        } catch (\Exception $e) {
            Log::error("AiService@generateQuestions failed: " . $e->getMessage());
            throw $e;
        }
        return null;
    }

    /**
     * Score a candidate against a job description.
     */
    public function scoreCandidate(string $jobDescription, string $resumeContent, string $coverLetter = '')
    {
        $providers = AiProvider::active()->byType('text')->get();

        if ($providers->isEmpty()) {
            Log::error("No active AI providers for candidate scoring.");
            return null;
        }

        $prompt = "You are an expert ATS (Applicant Tracking System). Evaluate this candidate's resume against the job description and cover letter (if provided).
Return ONLY a valid JSON object matching this exact structure:
{
  \"score\": (integer 0-100),
  \"recommendation\": (string e.g. \"Strong Match\", \"Average Match\", \"Poor Match\"),
  \"strengths\": [(array of short strings, max 5)],
  \"concerns\": [(array of short strings, max 5)],
  \"summary\": (string brief overview of alignment)
}

Job Description:
{$jobDescription}

Candidate Resume:
{$resumeContent}

Cover Letter:
" . ($coverLetter ?: 'Not provided');

        foreach ($providers as $provider) {
            try {
                $response = $this->callProvider($provider, $prompt, true);
                if ($response) {
                    $cleaned = preg_replace('/^```json\s*|\s*```$/s', '', trim($response));
                    $data = json_decode($cleaned, true);
                    if ($data && isset($data['score'])) {
                        return $data;
                    }
                }
            } catch (\Exception $e) {
                Log::warning("AI Provider {$provider->name} candidate scoring failed: " . $e->getMessage());
                continue;
            }
        }
        return null;
    }

    /**
     * Internal helper to call text providers (OpenAI-compatible mostly).
     */
    protected function callProvider(AiProvider $provider, string $content, bool $jsonMode = false)
    {
        $driver = strtolower($provider->driver);
        
        // Handle Google Gemini specifically
        if ($driver === 'google') {
            return $this->callGoogleGemini($provider, $content, $jsonMode);
        }

        // Handle Anthropic / Claude specifically
        if ($driver === 'anthropic' || $driver === 'claude') {
            return $this->callAnthropicClaude($provider, $content, $jsonMode);
        }

        // Default URLs for common drivers if not provided
        $url = $provider->base_url;
        if (!$url) {
            $url = match ($driver) {
                'deepseek' => 'https://api.deepseek.com/chat/completions',
                'groq' => 'https://api.groq.com/openai/v1/chat/completions',
                default => 'https://api.openai.com/v1/chat/completions'
            };
        } else {
            // If base_url is provided, ensure it ends with /chat/completions for OpenAI-compatible drivers
            if (!str_ends_with($url, '/chat/completions') && !str_ends_with($url, '/generateContent')) {
                $url = rtrim($url, '/') . '/chat/completions';
            }
        }
        
        $payload = [
            'model' => $provider->model,
            'messages' => [
                ['role' => 'system', 'content' => $jsonMode ? 'You are a data extractor. Always return valid JSON.' : 'You are a professional career content rewriter.'],
                ['role' => 'user', 'content' => $content]
            ],
        ];

        // Omit temperature for reasoning models (o1, o3, gpt-5.5) which only support default value 1
        $lowerModel = strtolower($provider->model);
        if (!str_contains($lowerModel, 'o1') && !str_contains($lowerModel, 'o3') && !str_contains($lowerModel, 'gpt-5.5')) {
            $payload['temperature'] = 0.3;
        }

        if ($jsonMode && !str_contains($lowerModel, 'o1')) {
            // response_format might also be rejected by strict reasoning models, but standard OpenAI models need it
            $payload['response_format'] = ['type' => 'json_object'];
        }

        $response = Http::withToken($provider->api_key)
            ->post($url, $payload);

        if ($response->successful()) {
            return $response->json('choices.0.message.content');
        }

        throw new \Exception("Provider {$provider->name} returned status " . $response->status() . ": " . $response->body());
    }

    /**
     * Call Google Gemini API natively.
     */
    protected function callGoogleGemini(AiProvider $provider, string $content, bool $jsonMode = false)
    {
        $model = $provider->model ?: 'gemini-1.5-flash';
        $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$provider->api_key}";

        $systemInstruction = $jsonMode 
            ? 'You are a data extractor. Always return valid JSON.' 
            : 'You are a professional career content rewriter.';

        $payload = [
            'contents' => [
                [
                    'role' => 'user',
                    'parts' => [
                        ['text' => $systemInstruction . "\n\nInput: " . $content]
                    ]
                ]
            ],
            'generationConfig' => [
                'temperature' => 0.3,
            ]
        ];

        if ($jsonMode) {
            $payload['generationConfig']['response_mime_type'] = 'application/json';
        }

        $response = Http::post($url, $payload);

        if ($response->successful()) {
            return $response->json('candidates.0.content.parts.0.text');
        }

        throw new \Exception("Google Gemini returned status " . $response->status() . ": " . $response->body());
    }

    /**
     * Call Anthropic Claude API natively.
     */
    protected function callAnthropicClaude(AiProvider $provider, string $content, bool $jsonMode = false)
    {
        $url = $provider->base_url ?: 'https://api.anthropic.com/v1/messages';
        
        $systemInstruction = $jsonMode 
            ? "You are a data extractor. Always return valid JSON. Output ONLY the raw JSON, no markdown formatting." 
            : "You are a professional career content rewriter.";

        $payload = [
            'model' => $provider->model ?: 'claude-3-opus-20240229',
            'max_tokens' => 4096,
            'temperature' => 0.3,
            'system' => $systemInstruction,
            'messages' => [
                ['role' => 'user', 'content' => $content]
            ],
        ];

        $response = Http::withHeaders([
            'x-api-key' => $provider->api_key,
            'anthropic-version' => '2023-06-01',
            'content-type' => 'application/json',
        ])->post($url, $payload);

        if ($response->successful()) {
            return $response->json('content.0.text');
        }

        throw new \Exception("Anthropic Claude returned status " . $response->status() . ": " . $response->body());
    }

    /**
     * Internal helper to call embedding providers.
     */
    protected function callEmbeddingProvider(AiProvider $provider, string $content)
    {
        // Zuqo AI or OpenAI embedding format
        $url = $provider->base_url ?: 'https://api.openai.com/v1/embeddings';
        
        $response = Http::withToken($provider->api_key)
            ->post($url, [
                'model' => $provider->model,
                'input' => $content,
            ]);

        if ($response->successful()) {
            return $response->json('data.0.embedding');
        }

        throw new \Exception("Embedding provider returned status " . $response->status());
    }
}
