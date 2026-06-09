<?php

namespace App\Http\Controllers\Api\Candidate;

use App\Http\Controllers\Controller;
use App\Models\AssessmentErrorReport;
use Illuminate\Http\Request;

class AssessmentErrorReportController extends Controller
{
    public function store(Request $request)
    {
        $request->validate([
            'assessment_id' => 'required|exists:assessments,id',
            'question_id' => 'nullable|exists:assessment_questions,id',
            'message' => 'required|string|max:1000',
        ]);

        $report = AssessmentErrorReport::create([
            'user_id' => $request->user()->id,
            'assessment_id' => $request->assessment_id,
            'question_id' => $request->question_id,
            'message' => $request->message,
            'status' => 'open',
        ]);

        return response()->json($report, 201);
    }
}
