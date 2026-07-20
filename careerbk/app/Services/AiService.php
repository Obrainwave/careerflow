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

                // Log::info("AI extractJobDetails raw response snippet: " . mb_substr((string) $response, 0, 800));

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
                            if (!is_array($job))
                                continue;
                            $normalized = [];
                            foreach ($job as $key => $value) {
                                $normalized[strtolower($key)] = is_string($value) ? trim($value) : $value;
                            }
                            $normalizedJobs[] = $normalized;
                        }
                        // Log::info("AI extractJobDetails parsed " . count($normalizedJobs) . " jobs. First job sample: " . json_encode(array_slice($normalizedJobs[0] ?? [], 0, 3)));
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
        return [
            [
                'title' => 'Unknown Job Title',
                'company_name' => 'Unknown Company',
                'category_name' => 'General Jobs',
                'location' => 'Remote / Not Specified',
                'description' => $content,
                'type' => 'Full-time',
                'salary_range' => null,
                'url' => null
            ]
        ];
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
        if (empty($text))
            return [];

        $prompt = "You are a business contact data extractor. The text below contains search results for: \"{$keyword}\".\n\nExtract every company contact you can find. Return ONLY a valid JSON array of objects.\n\nEach object MUST have these EXACT keys (use null if not found):\n- name    (string) Company or business name\n- email   (string or null) Contact email address\n- phone   (string or null) Contact phone number\n- address (string or null) Physical address\n- website (string or null) Company website URL\n\nRULES:\n- Output ONLY the raw JSON array — no markdown, no explanation.\n- If no contacts found, return: []\n- Never invent data. Only use what is explicitly in the text.\n\nText:\n{$text}";

        foreach ($providers as $provider) {
            try {
                $response = $this->callProvider($provider, $prompt, true);
                if (!$response)
                    continue;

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
                        if (!is_array($item))
                            continue;
                        $out[] = [
                            'name' => $item['name'] ?? null,
                            'email' => $item['email'] ?? null,
                            'phone' => $item['phone'] ?? null,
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
     * Generate high-quality interview questions for a specific pack.
     */
    public function generateQuestionsForPack(\App\Models\InterviewPack $pack, int $count = 5, string $customPrompt = ''): array
    {
        $providers = AiProvider::active()->byType('text')->get();

        if ($providers->isEmpty()) {
            Log::error("AiService@generateQuestionsForPack: No active AI text providers found.");
            return [];
        }

        $existingQuestions = $pack->questions()->pluck('question')->toArray();
        $existingQuestionsList = empty($existingQuestions) ? "None yet." : implode("\n- ", $existingQuestions);

        $prompt = "You are a senior hiring manager and domain expert writing a real interview guide for internal use.\n\nInterview Pack Title: {$pack->title}\nInterview Pack Description: {$pack->description}\n\nExisting questions already in this pack (DO NOT generate anything semantically similar to these):\n- {$existingQuestionsList}\n\n"
            . ($customPrompt ? "ADDITIONAL INSTRUCTIONS:\n{$customPrompt}\n\n" : "")
            . "Generate EXACTLY {$count} new, highly specific interview questions for this role. Each question must feel like something a real, experienced interviewer would actually ask on the job, not a textbook exercise.\n\nFor each question, return a JSON object with these EXACT keys:\n\n- question (string): The interview question itself.\n\n- expected_response (string): A concrete example of what a strong, senior-level candidate would say. Write this as a first-person sample answer. It must be specific, technical where relevant, and show real-world judgment, not a generic outline.\n\n- explanation (string): This is the most important field. Write this as expert interviewer notes structured in 4 parts:\n  1. WHY THIS QUESTION IS BEING ASKED: What specific skill, experience, or judgment it is probing and why it matters in this role.\n  2. STRONG VS WEAK ANSWER: Describe the meaningful difference between a candidate who truly understands this topic versus one giving a surface-level or memorised response. Be specific.\n  3. COMMON MISTAKE TO NAME: Describe a specific error, misconception, or shallow pattern that less experienced candidates fall into on this exact topic. Explain why it is wrong.\n  4. WHAT IT TELLS YOU: What a thoughtful answer signals about real-world experience, and what a vague answer signals instead.\n\nThe explanation must read like notes written for another senior colleague: detailed, opinionated, and grounded in real scenarios. A single generic sentence like 'This question assesses communication skills' is completely unacceptable.\n\nRULES:\n- Output ONLY the raw JSON array, no markdown fences, no preamble.\n- Every explanation must be at minimum 3 detailed paragraphs.\n- Every expected_response must be a specific first-person sample answer, not a bullet-pointed outline.";

        foreach ($providers as $provider) {
            try {
                $response = $this->callProvider($provider, $prompt, true);

                if ($response) {
                    $cleaned = preg_replace('/^```json\s*|\s*```$/s', '', trim($response));

                    // Strip control characters (tabs, newlines inside strings, etc.) that break json_decode
                    $cleaned = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', '', $cleaned);

                    $data = json_decode($cleaned, true);

                    if (json_last_error() !== JSON_ERROR_NONE) {
                        Log::warning("AiService@generateQuestionsForPack JSON parse error: " . json_last_error_msg());
                        continue;
                    }

                    // Handle {questions:[...]} wrapper just in case
                    if ($data && is_array($data) && !isset($data[0])) {
                        $first = array_key_first($data);
                        $data = is_array($data[$first]) ? $data[$first] : [$data];
                    }

                    if ($data && is_array($data)) {
                        $validQuestions = [];
                        foreach ($data as $item) {
                            if (!is_array($item)) continue;
                            if (!empty($item['question']) && !empty($item['expected_response'])) {

                                // Explanation may come back as an array of parts — flatten to a string
                                $explanation = $item['explanation'] ?? '';
                                if (is_array($explanation)) {
                                    $explanation = implode("\n\n", array_map(function ($part) {
                                        if (is_array($part)) {
                                            // E.g. [{"heading": "...", "content": "..."}]
                                            $heading = $part['heading'] ?? $part['title'] ?? '';
                                            $content = $part['content'] ?? $part['text'] ?? implode(' ', array_values(array_filter($part, 'is_string')));
                                            return $heading ? "{$heading}\n{$content}" : $content;
                                        }
                                        return (string) $part;
                                    }, $explanation));
                                }

                                $validQuestions[] = [
                                    'question' => $item['question'],
                                    'expected_response' => $item['expected_response'],
                                    'explanation' => $this->plainTextToHtml((string) $explanation),
                                ];
                            }
                        }
                        if (count($validQuestions) > 0) {
                            Log::info("AiService@generateQuestionsForPack generated " . count($validQuestions) . " questions via {$provider->name}.");
                            return $validQuestions;
                        }
                    }
                }
            } catch (\Exception $e) {
                Log::warning("AiService@generateQuestionsForPack provider {$provider->name} failed: " . $e->getMessage());
                continue;
            }
        }

        Log::error("AiService@generateQuestionsForPack: All AI providers failed.");
        return [];
    }

    /**
     *
     * Calculate AI credits to deduct based on actual token usage.
     */
    public function calculateCreditsFromTokens(int $promptTokens, int $completionTokens): int
    {
        $totalTokens = $promptTokens + $completionTokens;
        if ($totalTokens <= 0)
            return 1;
        return max(5, (int) ceil($totalTokens / 1000));
    }

    /**
     * Score a candidate against a job description and optional supplementary prompt.
     */
    public function scoreCandidate(string $jobDescription, string $resumeContent, string $coverLetter = '', string $supplementaryPrompt = '')
    {
        $providers = AiProvider::active()->byType('text')->get();

        if ($providers->isEmpty()) {
            Log::error("No active AI providers for candidate scoring.");
            return null;
        }

        $prompt = "You are an expert ATS (Applicant Tracking System). Evaluate this candidate's resume against the target job description and cover letter (if provided).";

        if (!empty(trim($supplementaryPrompt))) {
            $prompt .= "\n\nCRITICAL EMPLOYER EVALUATION INSTRUCTION:\n" . trim($supplementaryPrompt);
        }

        $prompt .= "\n\nReturn ONLY a valid JSON object matching this exact structure:
{
  \"score\": (integer 0-100),
  \"recommendation\": (string e.g. \"Strong Match\", \"Average Match\", \"Poor Match\"),
  \"strengths\": [(array of short strings, max 5)],
  \"concerns\": [(array of short strings, max 5)],
  \"summary\": (string brief overview of alignment)
}

Target Job Description / Context:
{$jobDescription}

Candidate Resume:
{$resumeContent}

Cover Letter:
" . ($coverLetter ?: 'Not provided');

        foreach ($providers as $provider) {
            try {
                $result = $this->callProviderDetailed($provider, $prompt, true);
                if ($result && !empty($result['content'])) {
                    $cleaned = preg_replace('/^```json\s*|\s*```$/s', '', trim($result['content']));
                    $data = json_decode($cleaned, true);
                    if ($data && isset($data['score'])) {
                        $promptTokens = $result['prompt_tokens'] ?? 0;
                        $completionTokens = $result['completion_tokens'] ?? 0;
                        $creditsDeducted = $this->calculateCreditsFromTokens($promptTokens, $completionTokens);

                        $data['prompt_tokens'] = $promptTokens;
                        $data['completion_tokens'] = $completionTokens;
                        $data['total_tokens'] = $promptTokens + $completionTokens;
                        $data['credits_deducted'] = $creditsDeducted;

                        return $data;
                    }
                }
            } catch (\Exception $e) {
                Log::warning("AI Provider {$provider->name} candidate scoring failed: " . $e->getMessage());
                continue;
            }
        }
        //  throw new \Exception("Provider {$provider->name} returned status ");
        return null;
    }

    /**
     * Internal helper to call text providers and return response with token metrics.
     */
    protected function callProviderDetailed(AiProvider $provider, string $content, bool $jsonMode = false): ?array
    {
        $driver = strtolower($provider->driver);

        if ($driver === 'google') {
            return $this->callGoogleGeminiDetailed($provider, $content, $jsonMode);
        }

        if ($driver === 'anthropic' || $driver === 'claude') {
            return $this->callAnthropicClaudeDetailed($provider, $content, $jsonMode);
        }

        $url = $provider->base_url;
        if (!$url) {
            $url = match ($driver) {
                'deepseek' => 'https://api.deepseek.com/chat/completions',
                'groq' => 'https://api.groq.com/openai/v1/chat/completions',
                default => 'https://api.openai.com/v1/chat/completions'
            };
        } else {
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

        $lowerModel = strtolower($provider->model);
        if (!str_contains($lowerModel, 'o1') && !str_contains($lowerModel, 'o3') && !str_contains($lowerModel, 'gpt-5.5')) {
            $payload['temperature'] = 0.3;
        }

        if ($jsonMode && !str_contains($lowerModel, 'o1') && in_array($driver, ['openai', 'deepseek'])) {
            $payload['response_format'] = ['type' => 'json_object'];
        }

        $response = Http::timeout(90)->withToken($provider->api_key)->post($url, $payload);

        if ($response->successful()) {
            $json = $response->json();
            return [
                'content' => $json['choices'][0]['message']['content'] ?? null,
                'prompt_tokens' => $json['usage']['prompt_tokens'] ?? 0,
                'completion_tokens' => $json['usage']['completion_tokens'] ?? 0,
            ];
        }

        throw new \Exception("Provider {$provider->name} returned status " . $response->status() . ": " . $response->body());
    }

    /**
     * Internal helper to call text providers (backward compatibility).
     */
    protected function callProvider(AiProvider $provider, string $content, bool $jsonMode = false)
    {
        $res = $this->callProviderDetailed($provider, $content, $jsonMode);
        return $res['content'] ?? null;
    }

    /**
     * Call Google Gemini API natively returning token usage.
     */
    protected function callGoogleGeminiDetailed(AiProvider $provider, string $content, bool $jsonMode = false): ?array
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

        $response = Http::timeout(90)->post($url, $payload);

        if ($response->successful()) {
            $json = $response->json();
            return [
                'content' => $json['candidates'][0]['content']['parts'][0]['text'] ?? null,
                'prompt_tokens' => $json['usageMetadata']['promptTokenCount'] ?? 0,
                'completion_tokens' => $json['usageMetadata']['candidatesTokenCount'] ?? 0,
            ];
        }

        throw new \Exception("Google Gemini returned status " . $response->status() . ": " . $response->body());
    }

    protected function callGoogleGemini(AiProvider $provider, string $content, bool $jsonMode = false)
    {
        $res = $this->callGoogleGeminiDetailed($provider, $content, $jsonMode);
        return $res['content'] ?? null;
    }

    /**
     * Call Anthropic Claude API natively returning token usage.
     */
    protected function callAnthropicClaudeDetailed(AiProvider $provider, string $content, bool $jsonMode = false): ?array
    {
        $url = $provider->base_url ?: 'https://api.anthropic.com/v1/messages';

        $systemInstruction = $jsonMode
            ? "You are a data extractor. Always return valid JSON. Output ONLY the raw JSON, no markdown formatting."
            : "You are a professional career content rewriter.";

        $modelName = $provider->model ?: 'claude-3-opus-20240229';

        $payload = [
            'model' => $modelName,
            'max_tokens' => 8192,
            'system' => $systemInstruction,
            'messages' => [
                ['role' => 'user', 'content' => $content]
            ],
        ];

        // Newer Claude models (claude-opus-4+, claude-3-7+, etc.) have deprecated temperature.
        // Only add temperature for older models.
        $lowerModel = strtolower($modelName);
        $skipTemperature = str_contains($lowerModel, 'opus-4') ||
            str_contains($lowerModel, 'sonnet-4') ||
            str_contains($lowerModel, 'haiku-4') ||
            str_contains($lowerModel, '3-7') ||
            str_contains($lowerModel, 'claude-4');

        if (!$skipTemperature) {
            $payload['temperature'] = 0.3;
        }

        $response = Http::timeout(90)->withHeaders([
            'x-api-key' => $provider->api_key,
            'anthropic-version' => '2023-06-01',
            'content-type' => 'application/json',
        ])->post($url, $payload);

        if ($response->successful()) {
            $json = $response->json();
            return [
                'content' => $json['content'][0]['text'] ?? null,
                'prompt_tokens' => $json['usage']['input_tokens'] ?? 0,
                'completion_tokens' => $json['usage']['output_tokens'] ?? 0,
            ];
        }

        throw new \Exception("Anthropic Claude returned status " . $response->status() . ": " . $response->body());
    }

    protected function callAnthropicClaude(AiProvider $provider, string $content, bool $jsonMode = false)
    {
        $res = $this->callAnthropicClaudeDetailed($provider, $content, $jsonMode);
        return $res['content'] ?? null;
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

    /**
     * Convert a plain-text string with paragraph breaks (\n\n) into HTML <p> tags.
     * Also handles AI-generated explanations where section headers are inline with no newlines.
     * This ensures AI-generated explanations render correctly in the RichEditor.
     */
    protected function plainTextToHtml(string $text): string
    {
        if (empty(trim($text))) {
            return '';
        }

        // If it already looks like HTML, return as-is
        if (str_contains($text, '<p>') || str_contains($text, '<br')) {
            return $text;
        }

        // Insert a double newline before known section headers so they become their own paragraphs.
        // This handles the case where the AI outputs all sections on one line.
        $sectionHeaders = [
            'WHY THIS QUESTION IS BEING ASKED',
            'WHY THIS QUESTION',
            'STRONG VS WEAK ANSWER',
            'STRONG VS WEAK',
            'COMMON MISTAKE TO NAME',
            'COMMON MISTAKE',
            'WHAT IT TELLS YOU',
            '1.',
            '2.',
            '3.',
            '4.',
        ];

        foreach ($sectionHeaders as $header) {
            // Only insert break if the header appears mid-sentence (not at the very start)
            $text = preg_replace('/(?<!\A)(?<![\n])(' . preg_quote($header, '/') . ')/', "\n\n$1", $text);
        }

        // Split on double newlines (paragraph breaks)
        $paragraphs = preg_split('/\n{2,}/', trim($text));
        $html = '';
        foreach ($paragraphs as $para) {
            $para = trim($para);
            if ($para === '') continue;
            // Replace single newlines within a paragraph with <br>
            $para = nl2br(htmlspecialchars($para, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'));
            $html .= "<p>{$para}</p>";
        }
        return $html;
    }
}
