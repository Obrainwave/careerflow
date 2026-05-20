<?php
require 'vendor/autoload.php';
$app = require_once 'bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Resume;
use App\Models\ResumeTemplate;

$resume = Resume::find(9);
$template = $resume->template;

$m = new \Mustache_Engine([
    'entity_flags' => ENT_QUOTES,
]);

$data = [
    'personal' => [
        'full_name' => $resume->full_name,
        'email'     => $resume->email,
        'phone'     => $resume->phone,
        'location'  => $resume->location,
        'website'   => $resume->website,
        'job_title' => $resume->job_title,
        'summary'   => $resume->summary,
    ],
    'experience'     => $resume->experience ?? [],
    'education'      => $resume->education ?? [],
    'skills'         => $resume->skills ?? [],
    'projects'       => $resume->projects ?? [],
    'certifications' => $resume->certifications ?? [],
    'languages'      => $resume->languages ?? [],
    'references'     => $resume->references ?? [],
    'has_experience'     => count($resume->experience ?? []) > 0,
    'has_education'      => count($resume->education ?? []) > 0,
    'has_skills'         => count($resume->skills ?? []) > 0,
    'has_projects'       => count($resume->projects ?? []) > 0,
    'has_certifications' => count($resume->certifications ?? []) > 0,
    'has_languages'      => count($resume->languages ?? []) > 0,
    'has_references'     => count($resume->references ?? []) > 0,
];

echo "Template Name: " . $template->name . "\n";
echo "Has Experience Flag: " . ($data['has_experience'] ? 'TRUE' : 'FALSE') . "\n";
echo "Experience Count: " . count($data['experience']) . "\n";
echo "--- RENDERED HTML SNAPSHOT ---\n";
echo $m->render($template->html_content, $data);
