<?php

namespace App\Http\Controllers\Api\Admin;
 
use App\Http\Controllers\Controller;
use App\Models\ResumeTemplate;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
 
class ResumeTemplateController extends Controller
{
    public function index()
    {
        try {
            return response()->json(ResumeTemplate::orderBy('name')->get());
        } catch (\Exception $e) {
            Log::error('ResumeTemplateController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch templates'], 500);
        }
    }
 
    public function store(Request $request)
    {
        try {
            // Pre-process metadata from JSON string to array (needed for FormData)
            if ($request->has('metadata') && is_string($request->metadata)) {
                $decoded = json_decode($request->metadata, true);
                if (json_last_error() === JSON_ERROR_NONE) {
                    $request->merge(['metadata' => $decoded]);
                }
            }

            // Cast is_active to boolean (FormData sends it as string "1" or "0")
            if ($request->has('is_active')) {
                $request->merge(['is_active' => filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN)]);
            }

            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'description' => 'nullable|string',
                'html_content' => 'required|string',
                'css_content' => 'nullable|string',
                'metadata' => 'nullable|array',
                'is_active' => 'boolean',
                'thumbnail' => 'nullable|image|max:2048',
            ]);
     
            if ($request->hasFile('thumbnail')) {
                $path = $request->file('thumbnail')->store('resume-templates', 'public');
                $validated['thumbnail'] = asset('storage/' . $path);
            }
     
            $template = ResumeTemplate::create($validated);
     
            return response()->json($template, 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('ResumeTemplateController@store failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create template'], 500);
        }
    }
 
    public function show(ResumeTemplate $resumeTemplate)
    {
        try {
            return response()->json($resumeTemplate);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Template not found'], 404);
        }
    }
 
    public function update(Request $request, ResumeTemplate $resumeTemplate)
    {
        try {
            // Pre-process metadata from JSON string to array
            if ($request->has('metadata') && is_string($request->metadata)) {
                $decoded = json_decode($request->metadata, true);
                if (json_last_error() === JSON_ERROR_NONE) {
                    $request->merge(['metadata' => $decoded]);
                }
            }

            // Cast is_active to boolean
            if ($request->has('is_active')) {
                $request->merge(['is_active' => filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN)]);
            }

            $validated = $request->validate([
                'name' => 'sometimes|required|string|max:255',
                'description' => 'nullable|string',
                'html_content' => 'sometimes|required|string',
                'css_content' => 'nullable|string',
                'metadata' => 'nullable|array',
                'is_active' => 'boolean',
                'thumbnail' => 'nullable|image|max:2048',
            ]);
     
            // Versioning Logic: If HTML, CSS, or Metadata actually changes, create a new version to preserve old resumes
            $criticalFieldsChanged = false;
            
            if ($request->has('html_content')) {
                $oldHtml = trim(str_replace("\r\n", "\n", $resumeTemplate->html_content ?? ''));
                $newHtml = trim(str_replace("\r\n", "\n", $request->input('html_content') ?? ''));
                if ($oldHtml !== $newHtml) {
                    $criticalFieldsChanged = true;
                }
            }
            if ($request->has('css_content')) {
                $oldCss = trim(str_replace("\r\n", "\n", $resumeTemplate->css_content ?? ''));
                $newCss = trim(str_replace("\r\n", "\n", $request->input('css_content') ?? ''));
                if ($oldCss !== $newCss) {
                    $criticalFieldsChanged = true;
                }
            }
            if ($request->has('metadata')) {
                $oldMeta = $resumeTemplate->metadata ?? [];
                $newMeta = $validated['metadata'] ?? [];
                
                // Use robust JSON string comparison with sorted keys to avoid false positives
                $oldMetaJson = json_encode($oldMeta);
                $newMetaJson = json_encode($newMeta);
                
                // If the arrays aren't strictly equal, check their JSON.
                if ($oldMeta != $newMeta) {
                    $criticalFieldsChanged = true;
                }
            }
            
            if ($criticalFieldsChanged) {
                if ($resumeTemplate->resumes()->exists()) {
                    $newTemplate = $resumeTemplate->replicate();
                    $newTemplate->fill($validated);
                    $newTemplate->version = $resumeTemplate->version + 1;
                    $newTemplate->parent_id = $resumeTemplate->id;
                    
                    if ($request->hasFile('thumbnail')) {
                        $path = $request->file('thumbnail')->store('resume-templates', 'public');
                        $newTemplate->thumbnail = asset('storage/' . $path);
                    }
                    
                    $newTemplate->save();
                    
                    // Deactivate the old one
                    $resumeTemplate->update(['is_active' => false]);
                    
                    return response()->json($newTemplate);
                }
            }
     
            if ($request->hasFile('thumbnail')) {
                $path = $request->file('thumbnail')->store('resume-templates', 'public');
                $validated['thumbnail'] = asset('storage/' . $path);
            }
     
            $resumeTemplate->update($validated);
     
            return response()->json($resumeTemplate);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('ResumeTemplateController@update failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to update template'], 500);
        }
    }
 
    public function destroy(ResumeTemplate $resumeTemplate)
    {
        try {
            // Only delete if no resumes are using it, otherwise deactivate
            if ($resumeTemplate->resumes()->exists()) {
                $resumeTemplate->update(['is_active' => false]);
                return response()->json(['message' => 'Template is in use. Deactivated instead of deleted.'], 200);
            }
     
            $resumeTemplate->delete();
            return response()->json(null, 204);
        } catch (\Exception $e) {
            Log::error('ResumeTemplateController@destroy failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete template'], 500);
        }
    }
}
