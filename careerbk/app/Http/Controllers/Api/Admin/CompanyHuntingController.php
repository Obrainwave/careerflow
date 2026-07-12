<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ScrapedCompany;
use App\Services\AiService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Jobs\ScrappedCompanyEmailJob;

class CompanyHuntingController extends Controller
{
    /**
     * GET /api/admin/company-hunting
     * Paginated list of stored scraped companies. Supports ?keyword= and ?page=
     */
    public function index(Request $request)
    {
        try {
            $query = ScrapedCompany::latest();

            if ($keyword = $request->query('keyword')) {
                $query->where(function ($q) use ($keyword) {
                    $q->where('keyword', 'ILIKE', "%{$keyword}%")
                      ->orWhere('name',    'ILIKE', "%{$keyword}%");
                });
            }

            return response()->json($query->paginate(50));
        } catch (\Exception $e) {
            Log::error('CompanyHuntingController@index: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch results.'], 500);
        }
    }

    /**
     * POST /api/admin/company-hunting/search
     * Body: { keyword: string, pages: int (1-5) }
     *
     * Flow:
     *  1. Call SerpAPI (Google search) for each page — returns clean JSON results
     *  2. Build structured text from title + snippet + link per result
     *  3. Send to AiService::extractCompanyContacts() — ONE AI call per page
     *  4. Deduplicate and save to scraped_companies
     */
    public function search(Request $request)
    {
        $request->validate([
            'keyword' => 'required|string|max:200',
            'pages'   => 'sometimes|integer|min:1|max:5',
        ]);

        $keyword  = trim($request->keyword);
        $pages    = (int) $request->input('pages', 2);
        $apiKey   = config('services.serpapi.key');

        if (empty($apiKey)) {
            return response()->json([
                'error' => 'SerpAPI key not configured. Add SERPAPI_KEY to your .env file.'
            ], 500);
        }

        $aiService = app(AiService::class);
        $saved = [];

        for ($page = 0; $page < $pages; $page++) {

            try {
                // SerpAPI Google search — no engine ID needed, just the API key
                // Docs: https://serpapi.com/search-api
                $response = Http::timeout(20)->get('https://serpapi.com/search.json', [
                    'engine'  => 'google',
                    'q'       => $keyword . ' company email contact',
                    'start'   => $page * 10,
                    'num'     => 10,
                    'api_key' => $apiKey,
                ]);

                if (!$response->successful()) {
                    Log::error("CompanyHuntingController SerpAPI error page {$page}: " . $response->body());
                    // Quota exhausted or bad key — stop all pages
                    if (in_array($response->status(), [401, 403, 429])) {
                        break;
                    }
                    continue;
                }

                $json    = $response->json();
                $results = $json['organic_results'] ?? [];

                if (empty($results)) {
                    Log::info("CompanyHuntingController: No results on page {$page} for '{$keyword}'");
                    continue;
                }

                // Build one readable text block from all 10 results — one AI call per page
                $textBlocks = [];
                foreach ($results as $item) {
                    $title   = $item['title']   ?? '';
                    $link    = $item['link']     ?? '';
                    $snippet = $item['snippet']  ?? '';

                    // SerpAPI sometimes provides rich_snippet with structured data
                    $richEmail = $item['rich_snippet']['top']['detected_extensions']['email'] ?? null;
                    $richPhone = $item['rich_snippet']['top']['detected_extensions']['phone'] ?? null;

                    $extra = implode(' | ', array_filter([
                        $richEmail ? "Email: {$richEmail}" : null,
                        $richPhone ? "Phone: {$richPhone}" : null,
                    ]));

                    $block = "Company: {$title}\nURL: {$link}\nDescription: {$snippet}";
                    if ($extra) $block .= "\nContact info: {$extra}";
                    $textBlocks[] = $block;
                }

                $fullText = implode("\n\n---\n\n", $textBlocks);

                // AI extracts contacts from the combined text
                $contacts = $aiService->extractCompanyContacts($fullText, $keyword);

                foreach ($contacts as $contact) {
                    // Require at least an email or a phone number to save
                    if (empty($contact['email']) && empty($contact['phone'])) continue;

                    // Deduplicate by email or phone + keyword
                    if (!empty($contact['email'])) {
                        $exists = ScrapedCompany::where('email', $contact['email'])
                            ->where('keyword', $keyword)
                            ->exists();
                        if ($exists) continue;
                    } elseif (!empty($contact['phone'])) {
                        $exists = ScrapedCompany::where('phone', $contact['phone'])
                            ->where('keyword', $keyword)
                            ->exists();
                        if ($exists) continue;
                    }

                    // Best-effort source URL match
                    $sourceUrl = null;
                    foreach ($results as $item) {
                        if (!empty($contact['name']) && stripos($item['title'] ?? '', $contact['name']) !== false) {
                            $sourceUrl = $item['link'];
                            break;
                        }
                    }

                    $record = ScrapedCompany::create([
                        'name'       => $contact['name'],
                        'email'      => $contact['email'],
                        'phone'      => $contact['phone'],
                        'address'    => $contact['address'],
                        'website'    => $contact['website'] ?? $sourceUrl,
                        'keyword'    => $keyword,
                        'source_url' => $sourceUrl,
                    ]);

                    $saved[] = $record;
                }

                if ($page < $pages - 1) sleep(1);

            } catch (\Exception $e) {
                Log::error("CompanyHuntingController@search page {$page}: " . $e->getMessage());
                continue;
            }
        }

        return response()->json([
            'status'  => 'success',
            'message' => count($saved) . ' companies found and saved.',
            'data'    => $saved,
            'keyword' => $keyword,
        ]);
    }

    /**
     * DELETE /api/admin/company-hunting/{id}
     */
    public function destroy($id)
    {
        try {
            ScrapedCompany::findOrFail($id)->delete();
            return response()->json(['message' => 'Record deleted.']);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete record.'], 500);
        }
    }

    /**
     * DELETE /api/admin/company-hunting/bulk-delete
     * Body: { ids: [1, 2, 3] }
     */
    public function bulkDelete(Request $request)
    {
        $request->validate(['ids' => 'required|array', 'ids.*' => 'integer']);

        try {
            ScrapedCompany::whereIn('id', $request->ids)->delete();
            return response()->json(['message' => count($request->ids) . ' records deleted.']);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Bulk delete failed.'], 500);
        }
    }

    /**
     * GET /api/admin/company-hunting/export
     * Streams a CSV download. Supports ?keyword= filter.
     */
    public function export(Request $request)
    {
        try {
            $query = ScrapedCompany::latest();
            if ($keyword = $request->query('keyword')) {
                $query->where('keyword', 'ILIKE', "%{$keyword}%");
            }
            $records = $query->get();

            $rows = [['ID', 'Company Name', 'Email', 'Phone', 'Address', 'Website', 'Keyword', 'Source URL', 'Scraped At']];
            foreach ($records as $r) {
                $rows[] = [
                    $r->id,
                    $r->name       ?? '',
                    $r->email      ?? '',
                    $r->phone      ?? '',
                    $r->address    ?? '',
                    $r->website    ?? '',
                    $r->keyword    ?? '',
                    $r->source_url ?? '',
                    $r->created_at?->toDateTimeString() ?? '',
                ];
            }

            $filename = 'company-hunting-' . now()->format('Y-m-d-His') . '.csv';
            $handle   = fopen('php://temp', 'r+');
            foreach ($rows as $row) fputcsv($handle, $row);
            rewind($handle);
            $csv = stream_get_contents($handle);
            fclose($handle);

            return response($csv, 200, [
                'Content-Type'        => 'text/csv',
                'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Export failed: ' . $e->getMessage()], 500);
        }
    }

    /**
     * POST /api/admin/company-hunting/send-email
     * Body: { ids: [1, 2, ...], subject: '...', body: '...' }
     */
    public function sendEmail(Request $request)
    {
        try {
            $request->validate([
                'ids' => 'required|array',
                'ids.*' => 'integer',
                'subject' => 'required|string|max:255',
                'body' => 'required|string',
            ]);

            $companies = ScrapedCompany::whereIn('id', $request->ids)->whereNotNull('email')->get();
            $count = 0;
            
            foreach ($companies as $company) {
                dispatch(new ScrappedCompanyEmailJob($company->email, $request->subject, $request->body));
                $count++;
            }
            
            return response()->json(['message' => "$count email(s) queued for sending."]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first(),
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Bulk email sending failed: ' . $e->getMessage());
            return response()->json(['error' => 'Email sending failed.'], 500);
        }
    }
    /**
     * POST /api/admin/company-hunting/test-send-email
     */
    public function testSendEmail(Request $request)
    {
        try {
            $request->validate([
                'email' => 'required|email',
                'subject' => 'required|string|max:255',
                'body' => 'required|string',
            ]);

            dispatch(new ScrappedCompanyEmailJob($request->email, $request->subject, $request->body));
            
            return response()->json(['message' => "Test email queued for sending to {$request->email}."]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first(),
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Test email sending failed: ' . $e->getMessage());
            return response()->json(['error' => 'Test email sending failed.'], 500);
        }
    }
}
