<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AssessmentErrorReport;
use Illuminate\Http\Request;

class AssessmentErrorReportController extends Controller
{
    public function index(Request $request)
    {
        $query = AssessmentErrorReport::with(['user', 'assessment', 'question'])->latest();
        
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        return response()->json($query->paginate(15));
    }

    public function update(Request $request, $id)
    {
        $report = AssessmentErrorReport::findOrFail($id);

        $request->validate([
            'status' => 'required|in:open,resolved'
        ]);

        $report->update([
            'status' => $request->status
        ]);

        return response()->json($report);
    }
}
