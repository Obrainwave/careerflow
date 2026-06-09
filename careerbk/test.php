<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$attempt = \App\Models\CandidateAttempt::with(['assessment', 'answers.question'])->latest()->first();
echo json_encode($attempt->toArray(), JSON_PRETTY_PRINT);
