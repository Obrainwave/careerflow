<?php

namespace App\Http\Controllers\Api;
 
use App\Http\Controllers\Controller;
use App\Models\ResumeTemplate;
use Illuminate\Http\Request;
 
class ResumeTemplateController extends Controller
{
    public function index()
    {
        return response()->json(ResumeTemplate::active()->latestVersions()->orderBy('name')->get(['id','name','description','thumbnail','version','metadata','is_active']));
    }
 
    public function show(ResumeTemplate $resumeTemplate)
    {
        if (!$resumeTemplate->is_active) {
            return response()->json(['error' => 'Template not active'], 404);
        }
        return response()->json($resumeTemplate);
    }
}

