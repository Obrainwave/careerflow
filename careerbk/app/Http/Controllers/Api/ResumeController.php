<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\GenerateResumePdf;
use App\Models\Resume;
use App\Models\ResumeTemplate;
use App\Models\ConversionLog;
use App\Services\BrevoService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Log;
use App\Services\ResumeParserService;

class ResumeController extends Controller
{
    /**
     * GET /api/resume
     * List authenticated user's resumes.
     */
    public function index(Request $request)
    {
        try {
            $resumes = Resume::where('user_id', $request->user()->id)
                ->with('template')
                ->orderBy('updated_at', 'desc')
                ->get();
            return response()->json($resumes);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch resumes'], 500);
        }
    }

    /**
     * POST /api/resume
     * Save or auto-save resume data, then dispatch conversion job.
     */
    public function store(Request $request)
    {
        try {
            $data = $request->validate([
                'id' => 'nullable|integer|exists:resumes,id',
                'full_name' => 'required|string|max:255',
                'job_title' => 'required|string|max:255',
                'email' => 'required|email|max:255',
                'phone' => 'nullable|string|max:50',
                'website' => 'nullable|url|max:255',
                'location' => 'nullable|string|max:255',
                'summary' => 'nullable|string',
                'skills' => 'nullable|array',
                'experience' => 'nullable|array',
                'education' => 'nullable|array',
                'projects' => 'nullable|array',
                'certifications' => 'nullable|array',
                'languages' => 'nullable|array',
                'references' => 'nullable|array',
                'social_links' => 'nullable|array',
                'hobbies' => 'nullable|array',
                'template_id' => 'required|integer',
                'status' => 'nullable|string',
                'completion_rate' => 'nullable|integer',
                'auto_save' => 'nullable|boolean',
            ]);

            $data['user_id'] = $request->user()->id;

            // Calculate completion rate based on filled sections
            $completionRate = 20; // 20% baseline for name/title/email
            if (!empty($data['phone']))
                $completionRate += 10;
            if (!empty($data['summary']))
                $completionRate += 15;
            if (!empty($data['skills']))
                $completionRate += 15;
            if (!empty($data['experience']))
                $completionRate += 20;
            if (!empty($data['education']))
                $completionRate += 10;
            if (!empty($data['projects']) || !empty($data['languages']))
                $completionRate += 10;
            $data['completion_rate'] = min(100, $completionRate);

            // Handle Template assignment
            $templateId = $request->input('template_id');

            $resume = Resume::where('user_id', $request->user()->id)->where('template_id', $templateId)->first();

            if ($resume) {

                // If it's a manual save (not auto-save) or template changed, verify template is active
                $template = ResumeTemplate::find($resume->template_id);
                if ($template && !$template->is_active) {
                    return response()->json([
                        'error' => 'Cannot assign an inactive template to this resume.'
                    ], 403);
                }

                $updateData = array_merge($data, [
                    'status' => $request->input('auto_save') ? $resume->status : 'pending',
                ]);

                // Ensure PDF path remains untouched
                if ($request->input('auto_save')) {
                    unset($updateData['pdf_path']);
                }

                $resume->update($updateData);
            } elseif ($request->input('id')) {
                $resume = Resume::where('user_id', $request->user()->id)->findOrFail($request->input('id'));

                // If it's a manual save (not auto-save) or template changed, verify template is active
                $templateChanged = $resume->template_id != $templateId;
                if (!$request->input('auto_save') || $templateChanged) {
                    if ($templateId) {
                        $template = ResumeTemplate::find($templateId);
                        if ($template && !$template->is_active) {
                            return response()->json([
                                'error' => 'Cannot assign an inactive template to this resume.'
                            ], 403);
                        }
                    }
                }

                $updateData = array_merge($data, [
                    'status' => $request->input('auto_save') ? $resume->status : 'pending',
                ]);

                // Ensure PDF path remains untouched
                if ($request->input('auto_save')) {
                    unset($updateData['pdf_path']);
                }

                $resume->update($updateData);
            } else {
                // If template is set, check if active
                if ($templateId) {
                    $template = ResumeTemplate::find($templateId);
                    if ($template && !$template->is_active) {
                        return response()->json([
                            'error' => 'Cannot create a resume with an inactive template.'
                        ], 403);
                    }
                }
                $resume = Resume::create($data);
            }

            // Dispatch to Horizon queue (Skip if it's just an auto-save)
            if (!$request->input('auto_save')) {
                GenerateResumePdf::dispatch($resume);

                // --- Analytics: Log Conversion ---
                ConversionLog::create([
                    'user_id' => $request->user()?->id,
                    'type' => 'resume_builder',
                    'target_id' => $resume->id,
                    'metadata' => [
                        'full_name' => $resume->full_name,
                        'job_title' => $resume->job_title,
                        'ip' => $request->ip(),
                    ]
                ]);

                // --- Brevo: Add to Nurture Sequence ---
                $brevo = app(BrevoService::class);
                $brevo->addContact($resume->email, [
                    'FIRSTNAME' => explode(' ', $resume->full_name)[0],
                    'LASTNAME' => explode(' ', $resume->full_name)[1] ?? '',
                    'JOB_TITLE' => $resume->job_title,
                ], [2]);
            }

            return response()->json([
                'id' => $resume->id,
                'status' => $resume->status,
                'completion_rate' => $resume->completion_rate,
                'message' => $request->input('auto_save') ? 'Draft autosaved' : 'Resume queued for PDF generation successfully.'
            ]);
        } catch (ValidationException $e) {
            // Track auto_save validation failure softly without crashing client
            Log::warning('Resume validation failed soft check', [
                'errors' => $e->errors(),
                'auto_save' => $request->input('auto_save'),
            ]);
            return response()->json([
                'error' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('ResumeController@store failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to store resume data'], 500);
        }
    }

    /**
     * GET /api/resume/{id}/status
     * Poll the status of a resume generation job.
     */
    public function status($id)
    {
        try {
            $resume = Resume::findOrFail($id);
            return response()->json([
                'id' => $resume->id,
                'status' => $resume->status,
                'pdf_url' => $resume->pdf_path ? asset('storage/' . $resume->pdf_path) : null,
                'error' => $resume->error_message
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Resume not found'], 404);
        }
    }

    /**
     * GET /api/resume/{id}/download
     * Serve dynamic resume PDF download with proper caching directives.
     */
    public function download($id)
    {
        Log::info("ResumeController@download called for ID: {$id}");
        try {
            $resume = Resume::findOrFail($id);

            if ($resume->status !== 'ready' || !$resume->pdf_path) {
                return response()->json(['message' => 'PDF not ready yet.'], 404);
            }

            // --- Analytics: Log PDF Download Conversion ---
            try {
                ConversionLog::create([
                    'user_id' => auth()->id() ?: $resume->user_id,
                    'type' => 'resume_download',
                    'target_id' => $resume->id,
                    'metadata' => [
                        'full_name' => $resume->full_name,
                        'job_title' => $resume->job_title,
                        'template_id' => $resume->template_id,
                        'ip' => request()->ip(),
                    ]
                ]);
            } catch (\Exception $ex) {
                Log::warning('Failed to log resume download conversion: ' . $ex->getMessage());
            }

            return Storage::download($resume->pdf_path, "{$resume->full_name}_Resume.pdf", [
                'Cache-Control' => 'no-cache, no-store, must-revalidate',
                'Pragma' => 'no-cache',
                'Expires' => '0',
            ]);
        } catch (\Exception $e) {
            Log::error('ResumeController@download failed: ' . $e->getMessage(), [
                'id' => $id,
                'path' => isset($resume) ? $resume->pdf_path : 'N/A',
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'error' => 'Failed to download resume',
                'message' => 'We are having some trouble downloading your resume. Please try again later or contact our support team if the issue persists.'
            ], 500);

            // Try fallback download method if it's a file exists issue
            // try {
            //     $path = Storage::disk('local')->path($resume->pdf_path);
            //     return response()->download($path, "Resume_{$id}.pdf");
            // } catch (\Exception $subE) {
            //     return response()->json([
            //         'error' => 'Failed to download resume',
            //         'message' => $e->getMessage() // Providing message for easier debugging
            //     ], 500);
            // }
        }
    }

    /**
     * DELETE /api/resume/{id}
     * Delete a resume template.
     */
    public function destroy($id)
    {
        try {
            $resume = Resume::where('user_id', auth()->id())->findOrFail($id);

            // Delete associated PDF if it exists
            if ($resume->pdf_path) {
                Storage::delete($resume->pdf_path);
            }

            $resume->delete();
            return response()->json(['message' => 'Resume deleted successfully.']);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to delete resume'], 500);
        }
    }

    /**
     * POST /api/resume/parse
     * Parse uploaded resume file (PDF or DOCX) into structured JSON.
     */
    public function parse(Request $request, ResumeParserService $parserService)
    {
        try {
            $request->validate([
                'file' => 'required|file|mimes:pdf,docx|max:5120',
            ]);

            $file = $request->file('file');
            $data = $parserService->parse($file);

            return response()->json([
                'success' => true,
                'data' => $data
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'error' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('ResumeController@parse failed: ' . $e->getMessage() . "\n" . $e->getTraceAsString());
            return response()->json([
                'error' => 'Failed to parse resume file',
                'message' => $e->getMessage(),
            ], 500);
        }
    }
}
