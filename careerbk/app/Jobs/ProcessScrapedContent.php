<?php

namespace App\Jobs;

use App\Models\Company;
use App\Models\JobPosting;
use App\Models\Category;
use App\Models\Destination;
use App\Models\ScrapingSession;
use App\Services\AiService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class ProcessScrapedContent implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $result;
    public $sessionId;
    public $type;

    /**
     * Create a new job instance.
     */
    public function __construct(array $result, $sessionId = null, $type = 'job')
    {
        $this->result = $result;
        $this->sessionId = $sessionId;
        $this->type = $type;
    }

    /**
     * Execute the job.
     */
    public function handle(AiService $aiService)
    {
        try {
            $data = $this->result['data'] ?? null;
            if (empty($data['content']) && empty($data['title'])) {
                $this->updateSessionProgress(false); // Fail if no content
                Log::error("No data found in scraper result for: " . ($this->result['url'] ?? 'unknown'));
                return;
            }

            $stats = ['duplicates' => 0, 'total' => 0];
            if ($this->type === 'travel') {
                $stats = $this->processTravel($data, $aiService);
            } else {
                $stats = $this->processJob($data, $aiService);
            }

            $this->updateSessionProgress(true, $stats['duplicates'], $stats['total']);

        } catch (\Exception $e) {
            $this->updateSessionProgress(false);

            Log::error("Failed to process scraped content: " . $e->getMessage(), [
                'result' => $this->result,
                'trace' => $e->getTraceAsString()
            ]);
            throw $e;
        }
    }

    protected function processJob($data, $aiService)
    {
        $existingCategories = Category::where('type', 'job')->get(['id', 'name'])->toArray();
        // Extract structured details using AI
        $extractedJobs = $aiService->extractJobDetails($data['content'] ?? $data['title'], $existingCategories);

        // Check if it returned a single job array (fallback)
        if (isset($extractedJobs['title'])) {
            $extractedJobs = [$extractedJobs];
        }

        $duplicatesFound = 0;

        foreach ($extractedJobs as $extracted) {
            // Find or create company
            $companyName = $extracted['company_name'] ?? 'Unknown Company';
            $title = $extracted['title'] ?? 'Unknown Job Title';

            $invalidNames = ['unknown job title', 'none', 'unknown', 'n/a', '', 'null'];
            if (in_array(strtolower($title), $invalidNames)) {
                Log::warning("AI extracted invalid job title: '{$title}'. Skipping.");
                continue;
            }

            $description = $extracted['description'] ?? ($data['content'] ?? 'No description provided.');
            $location = $extracted['location'] ?? $extracted['job_location'] ?? 'Remote / Not Specified';
            $type = $extracted['type'] ?? $extracted['job_type'] ?? 'Full-time';

            // --- Salary parsing (structured object preferred, string fallback) ---
            $salaryMetadata = $this->parseSalaryMetadata($extracted);

            // --- URL resolution ---
            // The AI may return a relative path or a full URL. We must NEVER fall
            // back to the listing page URL ($this->result['url']) because that
            // would save the search/browse page for every job.
            $jobUrl = $this->resolveJobUrl(
                $extracted['url'] ?? $extracted['job_url'] ?? null,
                $this->result['url'] ?? null
            );

            if (!$jobUrl) {
                Log::warning("No individual job URL found for '{$title}' at '{$companyName}'. Storing without external_url.");
            }

            $company = Company::firstOrCreate(
                ['name' => $companyName],
                ['slug' => Str::slug($companyName)]
            );

            $categoryName = $extracted['category_name'] ?? 'General Jobs';
            
            // Find existing category (case-insensitive) or create new
            $category = Category::whereRaw('LOWER(name) = ?', [strtolower(trim($categoryName))])
                ->where('type', 'job')
                ->first();

            if (!$category) {
                $categorySlug = Str::slug($categoryName);
                if (Category::where('slug', $categorySlug)->exists()) {
                    $categorySlug .= '-' . Str::random(4);
                }

                $category = Category::create([
                    'name' => trim($categoryName),
                    'slug' => $categorySlug,
                    'type' => 'job',
                    'icon' => 'briefcase',
                ]);
            }

            // Generate a robust base slug
            $baseSlug = Str::slug($title . '-' . $company->name . '-' . $location);
            
            // Check for existing job by unique attributes (title, company, location)
            $existingJob = JobPosting::where('title', $title)
                ->where('company_id', $company->id)
                ->where('location', $location)
                ->first();

            $slug = $existingJob ? $existingJob->slug : $baseSlug;

            // Ensure slug uniqueness if creating new
            if (!$existingJob && JobPosting::where('slug', $slug)->exists()) {
                $slug = $baseSlug . '-' . Str::random(5);
            }

            // Create or update job posting
            $jobPosting = JobPosting::updateOrCreate(
                // Use strict matching criteria for duplicate checking
                [
                    'company_id' => $company->id,
                    'title' => $title,
                    'location' => $location,
                ],
                [
                    'slug' => $slug,
                    'category_id' => $category->id,
                    'external_url' => $jobUrl,
                    'application_type' => 'external',
                    'description' => $description,
                    'type' => $type,
                    'salary_metadata' => $salaryMetadata ?: null,
                    'is_active' => true,
                ]
            );

            if (!$jobPosting->wasRecentlyCreated) {
                $duplicatesFound++;
                Log::info("Updated existing job (duplicate): {$title} at {$companyName}");
            } else {
                Log::info("Processed and saved NEW job: {$title} at {$companyName}");
            }
        }

        return ['duplicates' => $duplicatesFound, 'total' => count($extractedJobs)];
    }

    /**
     * Resolve a per-job URL against the scraped page's base origin.
     *
     * Rules:
     *  - If $rawUrl is already a valid absolute URL → return it.
     *  - If $rawUrl is a relative path (/listings/xyz) → prepend the origin of $listingUrl.
     *  - If $rawUrl is null or invalid AND $listingUrl is itself a listing/search page → return null.
     *  - We never return $listingUrl as the job URL (that would tag every job with the search page).
     */
    protected function resolveJobUrl(?string $rawUrl, ?string $listingUrl): ?string
    {
        // Clean up value like 'null', 'N/A', labels returned by AI
        $invalidValues = ['null', 'n/a', 'none', '', 'easy apply', 'apply'];
        if (!$rawUrl || in_array(strtolower(trim($rawUrl)), $invalidValues)) {
            return null;
        }

        // Already a valid absolute URL
        if (filter_var($rawUrl, FILTER_VALIDATE_URL)) {
            return $rawUrl;
        }

        // Relative path — resolve against the origin of the scraped listing page
        if ($listingUrl && filter_var($listingUrl, FILTER_VALIDATE_URL)) {
            $parsed = parse_url($listingUrl);
            if (isset($parsed['scheme'], $parsed['host'])) {
                $origin = $parsed['scheme'] . '://' . $parsed['host'];
                $resolved = $origin . '/' . ltrim($rawUrl, '/');
                if (filter_var($resolved, FILTER_VALIDATE_URL)) {
                    return $resolved;
                }
            }
        }

        return null;
    }

    /**
     * Parse salary information from the AI-extracted job data.
     *
     * The AI now returns a structured `salary` object:
     *   { min: 150000, max: 250000, currency: 'NGN', period: 'monthly' }
     *
     * Older prompts returned a `salary_range` string — we handle that as a
     * fallback by storing it under the `range` key so existing UI still works.
     */
    protected function parseSalaryMetadata(array $extracted): ?array
    {
        // Preferred: structured salary object from the new prompt
        $salary = $extracted['salary'] ?? null;
        if (is_array($salary)) {
            $min = isset($salary['min']) && is_numeric($salary['min']) ? (float) $salary['min'] : null;
            $max = isset($salary['max']) && is_numeric($salary['max']) ? (float) $salary['max'] : null;
            $currency = isset($salary['currency']) && is_string($salary['currency']) && $salary['currency'] !== 'null'
                ? strtoupper(trim($salary['currency'])) : null;

            // Map common symbols to 3-letter codes if AI returned symbols
            $symbolMap = [
                '₦' => 'NGN',
                '$' => 'USD',
                '£' => 'GBP',
                '€' => 'EUR',
            ];
            if (isset($symbolMap[$currency])) {
                $currency = $symbolMap[$currency];
            }

            $period = isset($salary['period']) && is_string($salary['period']) && $salary['period'] !== 'null'
                ? strtolower(trim($salary['period'])) : null;

            // Only return metadata if we have at least one meaningful value
            if ($min !== null || $max !== null || $currency !== null) {
                return array_filter([
                    'min'      => $min,
                    'max'      => $max,
                    'currency' => $currency,
                    'period'   => $period,
                ], fn($v) => $v !== null);
            }
        }

        // Fallback: legacy string like "$50k – $70k" or "₦150,000/month"
        $rangeStr = $extracted['salary_range'] ?? null;
        if ($rangeStr && is_string($rangeStr) && !in_array(strtolower(trim($rangeStr)), ['null', 'n/a', 'none', ''])) {
            return ['range' => trim($rangeStr)];
        }

        return null;
    }

    protected function processTravel($data, $aiService)
    {
        $duplicatesFound = 0;
        
        // Extract structured details using AI for travel
        $extracted = $aiService->extractDestinationDetails($data['content'] ?? $data['title']);

        // Check if array of destinations
        if (isset($extracted['name'])) {
            $extracted = [$extracted];
        }

        $totalFound = count($extracted);

        foreach ($extracted as $item) {
            $name = $item['name'] ?? 'Unknown Destination';

            $invalidNames = ['unknown destination', 'none', 'unknown', 'n/a', '', 'null'];
            if (in_array(strtolower($name), $invalidNames)) {
                Log::warning("AI extracted invalid destination name: '{$name}'. Skipping.");
                continue;
            }

            $country = $item['country'] ?? 'International';
            $description = $item['description'] ?? ($data['content'] ?? 'No description provided.');
            
            $destination = Destination::updateOrCreate(
                ['slug' => Str::slug($name)],
                [
                    'name' => $name,
                    'country' => $country,
                    'description' => $description,
                    'cost_of_living' => $item['cost_of_living'] ?? 'N/A',
                    'internet_speed' => $item['internet_speed'] ?? 'N/A',
                    'is_active' => false,
                ]
            );

            if (!$destination->wasRecentlyCreated) {
                $duplicatesFound++;
            }

            Log::info("Successfully processed and saved destination: {$name}");
        }

        return ['duplicates' => $duplicatesFound, 'total' => $totalFound];
    }


    protected function updateSessionProgress(bool $success = true, int $duplicates = 0, int $totalFound = 0)
    {
        if ($this->sessionId) {
            $session = ScrapingSession::find($this->sessionId);
            if ($session) {
                $session->increment('processed_targets');
                if ($success) {
                    $newItems = max(0, $totalFound - $duplicates);
                    if ($newItems > 0) {
                        $session->increment('successful_targets', $newItems);
                    }
                } else {
                    $session->increment('failed_targets');
                }

                if ($duplicates > 0) {
                    $session->increment('duplicate_targets', $duplicates);
                }

                if ($session->processed_targets >= $session->total_targets) {
                    $session->update(['status' => 'completed', 'completed_at' => now()]);
                }
            }
        }
    }
}
