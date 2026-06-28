<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class CategoryController extends Controller
{
    public function index(Request $request)
    {
        try {
            $query = Category::with('parent');

            if ($request->has('search')) {
                $search = $request->query('search');
                $query->where(function($q) use ($search) {
                    $q->where('name', 'ilike', "%{$search}%")
                      ->orWhere('slug', 'ilike', "%{$search}%");
                });
            }

            if ($request->has('type') && $request->query('type') !== 'all') {
                $query->where('type', $request->query('type'));
            }

            $perPage = $request->query('per_page', 10);
            
            if ($perPage === 'all') {
                $categories = $query->orderBy('name')->get();
            } else {
                $categories = $query->orderBy('name')->paginate($perPage);
            }

            return response()->json($categories);
        } catch (\Exception $e) {
            Log::error('Admin\CategoryController@index failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch categories'], 500);
        }
    }
 
    public function store(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => 'required|string',
                'slug' => 'required|string|unique:categories,slug',
                'parent_id' => 'nullable|exists:categories,id',
                'type' => 'required|string', // job, travel, blog
                'description' => 'nullable|string',
                'icon' => 'nullable|string',
            ]);
 
            $category = Category::create($data);
            return response()->json(['data' => $category, 'message' => 'Category created successfully'], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Admin\CategoryController@store failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create category'], 500);
        }
    }
 
    public function show(Category $category)
    {
        try {
            return response()->json(['data' => $category->load('children')]);
        } catch (\Exception $e) {
            Log::error('Admin\CategoryController@show failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch category'], 500);
        }
    }
 
    public function update(Request $request, Category $category)
    {
        try {
            $data = $request->validate([
                'name' => 'string',
                'slug' => 'string|unique:categories,slug,' . $category->id,
                'parent_id' => 'nullable|exists:categories,id',
                'type' => 'string',
                'description' => 'nullable|string',
                'icon' => 'nullable|string',
            ]);
 
            $category->update($data);
            return response()->json(['data' => $category, 'message' => 'Category updated successfully']);
        } catch (ValidationException $e) {
            return response()->json([
                'error'  => collect($e->errors())->flatten()->first() ?? 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Admin\CategoryController@update failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to update category'], 500);
        }
    }
 
    public function destroy(Category $category)
    {
        try {
            if ($category->children()->count() > 0) {
                return response()->json(['error' => 'Cannot delete category with sub-categories'], 400);
            }
            
            $category->delete();
            return response()->json(['message' => 'Category deleted successfully']);
        } catch (\Exception $e) {
            Log::error('Admin\CategoryController@destroy failed: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to delete category'], 500);
        }
    }
}
