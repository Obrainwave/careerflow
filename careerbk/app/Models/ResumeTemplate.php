<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ResumeTemplate extends Model
{
    protected $fillable = [
        'name',
        'description',
        'thumbnail',
        'html_content',
        'css_content',
        'metadata',
        'version',
        'parent_id',
        'is_active',
    ];

    protected $casts = [
        'metadata' => 'json',
        'is_active' => 'boolean',
    ];

    protected $appends = ['resumes_count', 'in_use'];

    // ── Relationships ────────────────────────────────
    public function resumes()
    {
        return $this->hasMany(Resume::class, 'template_id');
    }

    public function parent()
    {
        return $this->belongsTo(ResumeTemplate::class, 'parent_id');
    }

    public function versions()
    {
        return $this->hasMany(ResumeTemplate::class, 'parent_id');
    }

    // ── Accessors ────────────────────────────────────
    public function getResumesCountAttribute(): int
    {
        return $this->resumes()->count();
    }

    public function getInUseAttribute(): bool
    {
        return $this->resumes()->exists();
    }

    // ── Scopes ───────────────────────────────────────

    /** Only templates visible to users (active, not archived versions) */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /** Leaf versions: templates that are not a parent of any other template */
    public function scopeLatestVersions($query)
    {
        $parentIds = static::whereNotNull('parent_id')->pluck('parent_id');
        return $query->whereNotIn('id', $parentIds);
    }
}
