<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$attempt = \App\Models\CandidateAttempt::with(['assessment', 'answers.question'])->latest()->first();
file_put_contents(__DIR__.'/attempt_dump.json', json_encode($attempt ? $attempt->toArray() : ['error' => 'no attempt'], JSON_PRETTY_PRINT));
