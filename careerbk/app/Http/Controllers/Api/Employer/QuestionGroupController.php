<?php

namespace App\Http\Controllers\Api\Employer;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\QuestionGroup;
use Illuminate\Http\Request;

class QuestionGroupController extends Controller
{
    public function index(Request $request)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        if (!$company) return response()->json(['error' => 'No company found'], 403);

        $perPage = $request->input('per_page', 15);
        $type = $request->input('type', 'custom'); // 'custom' or 'global'
        $search = $request->input('search');

        $query = QuestionGroup::withCount('questions');

        if ($type === 'global') {
            $query->whereNull('company_id');
        } else {
            $query->where('company_id', $company->id);
        }

        if ($search) {
            $query->where(function($q) use ($search) {
                $q->where('name', 'ilike', "%{$search}%")
                  ->orWhere('description', 'ilike', "%{$search}%");
            });
        }

        $groups = $query->paginate($perPage);
            
        return response()->json($groups);
    }

    public function store(Request $request)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        if (!$company) return response()->json(['error' => 'No company found'], 403);

        $request->validate([
            'name' => 'required|string|max:150',
            'description' => 'nullable|string'
        ]);

        $group = QuestionGroup::create([
            'company_id' => $company->id,
            'name' => $request->name,
            'description' => $request->description,
        ]);

        return response()->json($group, 201);
    }

    public function show(Request $request, $id)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        
        $group = QuestionGroup::withCount('questions')
            ->where(function($q) use ($company) {
                $q->whereNull('company_id')->orWhere('company_id', $company->id);
            })
            ->findOrFail($id);
            
        return response()->json($group);
    }

    public function update(Request $request, $id)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        
        // Only allow updating their own groups
        $group = QuestionGroup::where('company_id', $company->id)->findOrFail($id);

        $request->validate([
            'name' => 'required|string|max:150',
            'description' => 'nullable|string'
        ]);

        $group->update($request->only('name', 'description'));

        return response()->json($group);
    }

    public function destroy(Request $request, $id)
    {
        $company = Company::where('user_id', $request->user()->id)->first();
        
        // Only allow deleting their own groups
        $group = QuestionGroup::where('company_id', $company->id)->findOrFail($id);
        
        // Delete associated questions
        $group->questions()->delete();
        $group->delete();

        return response()->json(null, 204);
    }
}
