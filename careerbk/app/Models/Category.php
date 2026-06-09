<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class Category extends Model
{
    protected $fillable = [
        'parent_id',
        'name',
        'slug',
        'type',
        'description',
    ];

    /**
     * Get the parent category.
     */
    public function parent()
    {
        return $this->belongsTo(Category::class, 'parent_id');
    }

    /**
     * Get the subcategories.
     */
    public function children()
    {
        return $this->hasMany(Category::class, 'parent_id');
    }

    /**
     * Scope a query to only include top-level categories.
     */
    public function scopeTopLevel($query)
    {
        return $query->whereNull('parent_id');
    }

    /**
     * Scope a query by type.
     */
    public function scopeOfType($query, $type)
    {
        return $query->where('type', $type);
    }

    public function getBranchIds(): array
    {
        $rows = DB::select(
            "
        WITH RECURSIVE ancestors AS (
            SELECT id, parent_id, type
            FROM categories
            WHERE id = ?

            UNION ALL

            SELECT c.id, c.parent_id, c.type
            FROM categories c
            INNER JOIN ancestors a
                ON a.parent_id = c.id
            WHERE c.type = a.type
        ),
        root AS (
            SELECT id
            FROM ancestors
            WHERE parent_id IS NULL
            LIMIT 1
        ),
        descendants AS (
            SELECT id, parent_id, type
            FROM categories
            WHERE id = (SELECT id FROM root)

            UNION ALL

            SELECT c.id, c.parent_id, c.type
            FROM categories c
            INNER JOIN descendants d
                ON c.parent_id = d.id
            WHERE c.type = d.type
        )
        SELECT id FROM descendants
        ",
            [$this->id]
        );

        return collect($rows)->pluck('id')->toArray();
    }

    public function getRelatedBranchIds(): array
    {
        return collect($this->getBranchIds())
            ->reject(fn($id) => $id == $this->id)
            ->values()
            ->toArray();
    }
}
