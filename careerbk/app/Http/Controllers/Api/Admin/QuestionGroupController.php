<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\QuestionGroup;
use Illuminate\Http\Request;

class QuestionGroupController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->input('per_page', 15);
        $search = $request->input('search');

        $query = QuestionGroup::withCount('questions')
            ->whereNull('company_id');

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
        $request->validate([
            'name' => 'required|string|max:150',
            'description' => 'nullable|string'
        ]);

        $group = QuestionGroup::create([
            'company_id' => null,
            'name' => $request->name,
            'description' => $request->description,
        ]);

        return response()->json($group, 201);
    }

    public function show($id)
    {
        $group = QuestionGroup::withCount('questions')
            ->whereNull('company_id')
            ->findOrFail($id);
            
        return response()->json($group);
    }

    public function update(Request $request, $id)
    {
        $group = QuestionGroup::whereNull('company_id')->findOrFail($id);

        $request->validate([
            'name' => 'required|string|max:150',
            'description' => 'nullable|string'
        ]);

        $group->update($request->only('name', 'description'));

        return response()->json($group);
    }

    public function destroy($id)
    {
        $group = QuestionGroup::whereNull('company_id')->findOrFail($id);
        
        // Also delete associated questions
        $group->questions()->delete();
        $group->delete();

        return response()->json(null, 204);
    }
}
