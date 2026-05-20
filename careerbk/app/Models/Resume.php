<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Resume extends Model
{
    protected $fillable = [
        'user_id',
        'full_name',
        'email',
        'phone',
        'location',
        'website',
        'job_title',
        'summary',
        'experience',
        'education',
        'skills',
        'projects',
        'certifications',
        'languages',
        'references',
        'social_links',
        'hobbies',
        'pdf_path',
        'status',
        'template_id',
    ];

    protected $casts = [
        'experience'     => 'json',
        'education'      => 'json',
        'skills'         => 'json',
        'projects'       => 'json',
        'certifications' => 'json',
        'languages'      => 'json',
        'references'     => 'json',
        'social_links'   => 'json',
        'hobbies'        => 'json',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function template()
    {
        return $this->belongsTo(ResumeTemplate::class, 'template_id');
    }
}
