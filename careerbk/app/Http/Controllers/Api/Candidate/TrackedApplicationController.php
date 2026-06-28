<?php

namespace App\Http\Controllers\Api\Candidate;

use App\Http\Controllers\Controller;
use App\Models\TrackedApplication;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Log;

class TrackedApplicationController extends Controller
{
    /**
     * List candidate's tracked applications.
     */
    public function index(Request $request)
    {
        try {
            $query = TrackedApplication::where('user_id', $request->user()->id);

            if ($request->filled('status') && $request->status !== 'all') {
                $query->where('status', $request->status);
            }

            if ($request->filled('source') && $request->source !== 'all') {
                $query->where('source', $request->source);
            }

            if ($request->filled('search')) {
                $search = $request->search;
                $query->where(function ($q) use ($search) {
                    $q->where('company', 'ilike', "%{$search}%")
                      ->orWhere('position', 'ilike', "%{$search}%");
                });
            }

            if ($request->boolean('all') || $request->input('per_page') == -1) {
                $applications = ['data' => $query->orderBy('application_date', 'desc')->orderBy('created_at', 'desc')->get()];
            } else {
                $perPage = (int) $request->input('per_page', 20);
                $applications = $query->orderBy('application_date', 'desc')->orderBy('created_at', 'desc')->paginate($perPage);
            }

            return response()->json($applications);
        } catch (\Exception $e) {
            Log::error("Failed to fetch tracked applications: " . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch tracked applications'], 500);
        }
    }

    /**
     * Store a new tracked application.
     */
    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'company' => 'required|string|max:255',
                'position' => 'required|string|max:255',
                'application_date' => 'required|date',
                'source' => 'required|string|in:careerflow,linkedin,company_website,referral,freelance,other',
                'salary_min' => 'nullable|integer|min:0',
                'salary_max' => 'nullable|integer|min:0',
                'salary_currency' => 'nullable|string|max:10',
                'status' => 'required|string|in:saved,applied,assessment,interview,final_interview,offer,rejected,accepted',
                'notes' => 'nullable|string|max:5000',
                'follow_up_date' => 'nullable|date',
            ]);

            $validated['user_id'] = $request->user()->id;
            $validated['salary_currency'] = $validated['salary_currency'] ?? 'USD';

            $trackedApp = TrackedApplication::create($validated);

            return response()->json($trackedApp, 201);
        } catch (ValidationException $e) {
            return response()->json(['errors' => $e->errors()], 422);
        } catch (\Exception $e) {
            Log::error("Failed to create tracked application: " . $e->getMessage());
            return response()->json(['error' => 'Failed to add application to tracker'], 500);
        }
    }

    /**
     * Update an existing tracked application.
     */
    public function update(Request $request, $id)
    {
        try {
            $trackedApp = TrackedApplication::where('user_id', $request->user()->id)->findOrFail($id);

            $validated = $request->validate([
                'company' => 'sometimes|required|string|max:255',
                'position' => 'sometimes|required|string|max:255',
                'application_date' => 'sometimes|required|date',
                'source' => 'sometimes|required|string|in:careerflow,linkedin,company_website,referral,freelance,other',
                'salary_min' => 'nullable|integer|min:0',
                'salary_max' => 'nullable|integer|min:0',
                'salary_currency' => 'nullable|string|max:10',
                'status' => 'sometimes|required|string|in:saved,applied,assessment,interview,final_interview,offer,rejected,accepted',
                'notes' => 'nullable|string|max:5000',
                'follow_up_date' => 'nullable|date',
            ]);

            $trackedApp->update($validated);

            return response()->json($trackedApp);
        } catch (ValidationException $e) {
            return response()->json(['errors' => $e->errors()], 422);
        } catch (\Exception $e) {
            Log::error("Failed to update tracked application #{$id}: " . $e->getMessage());
            return response()->json(['error' => 'Failed to update application'], 500);
        }
    }

    /**
     * Delete a tracked application.
     */
    public function destroy(Request $request, $id)
    {
        try {
            $trackedApp = TrackedApplication::where('user_id', $request->user()->id)->findOrFail($id);
            $trackedApp->delete();

            return response()->json(['message' => 'Application removed successfully']);
        } catch (\Exception $e) {
            Log::error("Failed to delete tracked application #{$id}: " . $e->getMessage());
            return response()->json(['error' => 'Failed to remove application'], 500);
        }
    }

    /**
     * Get smart statistics and analytics for the candidate's tracker dashboard.
     */
    public function stats(Request $request)
    {
        try {
            $userId = $request->user()->id;
            $allApps = TrackedApplication::where('user_id', $userId)->get();

            $total = $allApps->count();
            $interviews = $allApps->whereIn('status', ['interview', 'final_interview'])->count();
            $offers = $allApps->whereIn('status', ['offer', 'accepted'])->count();
            $rejections = $allApps->where('status', 'rejected')->count();

            // Active / Applied pool (excluding saved draft state)
            $submittedApps = $allApps->where('status', '!=', 'saved');
            $submittedCount = $submittedApps->count();

            // Response Rate: applications that received any status progression beyond 'applied'
            $respondedCount = $submittedApps->whereIn('status', ['assessment', 'interview', 'final_interview', 'offer', 'accepted', 'rejected'])->count();
            $responseRate = $submittedCount > 0 ? round(($respondedCount / $submittedCount) * 100) : 0;

            // Interview Rate: applications that reached interview stage out of total active submitted applications
            $interviewRate = $submittedCount > 0 ? round(($interviews / $submittedCount) * 100) : 0;

            // Status counts breakdown
            $statusBreakdown = [
                'saved' => $allApps->where('status', 'saved')->count(),
                'applied' => $allApps->where('status', 'applied')->count(),
                'assessment' => $allApps->where('status', 'assessment')->count(),
                'interview' => $allApps->where('status', 'interview')->count(),
                'final_interview' => $allApps->where('status', 'final_interview')->count(),
                'offer' => $allApps->where('status', 'offer')->count(),
                'rejected' => $allApps->where('status', 'rejected')->count(),
                'accepted' => $allApps->where('status', 'accepted')->count(),
            ];

            // Unique candidate companies for autocomplete
            $savedCompanies = TrackedApplication::where('user_id', $userId)
                ->distinct()
                ->pluck('company')
                ->filter()
                ->values();

            // Common global companies for quick selection (privacy safe, no system DB access)
            $commonCompanies = collect([
                'Google', 'Microsoft', 'Amazon', 'Apple', 'Meta', 'Netflix', 'Stripe', 
                'Airbnb', 'Uber', 'Spotify', 'Salesforce', 'Adobe', 'Oracle', 'IBM', 
                'LinkedIn', 'Shopify', 'Twitter / X', 'Tesla', 'ByteDance', 'Zoom'
            ]);

            // Merge user's saved companies first, followed by common companies, and deduplicate
            $companySuggestions = $savedCompanies->concat($commonCompanies)->unique()->values();

            return response()->json([
                'total_applications' => $total,
                'interviews' => $interviews,
                'offers' => $offers,
                'rejections' => $rejections,
                'response_rate' => $responseRate,
                'interview_rate' => $interviewRate,
                'status_breakdown' => $statusBreakdown,
                'company_suggestions' => $companySuggestions,
            ]);
        } catch (\Exception $e) {
            Log::error("Failed to fetch tracker stats: " . $e->getMessage());
            return response()->json(['error' => 'Failed to load tracker stats'], 500);
        }
    }

    /**
     * Export candidate's tracked applications to CSV/Excel.
     */
    public function export(Request $request)
    {
        try {
            $userId = $request->user()->id;
            $applications = TrackedApplication::where('user_id', $userId)
                ->orderBy('application_date', 'desc')
                ->get();

            $fileName = "job_applications_" . date('Y-m-d') . ".csv";

            $columns = [
                'Company',
                'Position',
                'Application Date',
                'Source',
                'Status',
                'Min Salary',
                'Max Salary',
                'Currency',
                'Follow-Up Date',
                'Notes',
                'Created At'
            ];

            $output = fopen('php://temp', 'r+');
            // Add UTF-8 BOM for proper Excel encoding of special characters
            fputs($output, "\xEF\xBB\xBF");
            fputcsv($output, $columns);

            foreach ($applications as $app) {
                $appDate = $app->application_date ? \Carbon\Carbon::parse($app->application_date)->format('Y-m-d') : '';
                $followDate = $app->follow_up_date ? \Carbon\Carbon::parse($app->follow_up_date)->format('Y-m-d') : '';
                $createdAt = $app->created_at ? \Carbon\Carbon::parse($app->created_at)->format('Y-m-d H:i:s') : '';

                fputcsv($output, [
                    $app->company,
                    $app->position,
                    $appDate,
                    ucwords(str_replace('_', ' ', $app->source)),
                    ucwords(str_replace('_', ' ', $app->status)),
                    $app->salary_min ?? '',
                    $app->salary_max ?? '',
                    $app->salary_currency ?? 'USD',
                    $followDate,
                    $app->notes ?? '',
                    $createdAt
                ]);
            }

            rewind($output);
            $csvContent = stream_get_contents($output);
            fclose($output);

            return response($csvContent, 200, [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
                'Content-Length' => (string) strlen($csvContent),
                'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
                'Pragma' => 'public',
                'Expires' => '0'
            ]);
        } catch (\Exception $e) {
            Log::error("Failed to export tracked applications: " . $e->getMessage());
            return response()->json(['error' => 'Failed to export applications'], 500);
        }
    }
}
