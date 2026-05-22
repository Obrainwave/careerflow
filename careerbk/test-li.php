<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$token = \App\Models\SocialAccount::where('platform','linkedin')->first()->access_token;
$response = \Illuminate\Support\Facades\Http::withHeaders([
    'Authorization' => 'Bearer ' . $token,
    'LinkedIn-Version' => '202312'
])->get('https://api.linkedin.com/v2/organizationAcls', [
    'q' => 'roleAssignee',
    'role' => 'ADMINISTRATOR',
    'state' => 'APPROVED'
]);

echo "HTTP " . $response->status() . "\n";
echo $response->body() . "\n";
