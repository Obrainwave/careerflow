<?php

namespace App\Services;

use App\Models\Category;

class CategoryService
{
    /**
     * Get all categories of a specific type in a hierarchical tree.
     */
    public function getTree(string $type)
    {
        return Category::where('type', $type)
            ->whereNull('parent_id')
            ->with('children')
            ->get();
    }

    /**
     * Create or update a category by slug.
     */
    public function updateOrCreate(array $data)
    {
        return Category::updateOrCreate(
            ['slug' => $data['slug']],
            $data
        );
    }
}
