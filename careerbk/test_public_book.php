<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);

$request = Illuminate\Http\Request::create('/api/backend/advert-slots/book', 'POST', [
    'advert_slot_id' => 1,
    'advertiser_name' => 'Test User',
    'advertiser_email' => 'test@example.com',
    'days_purchased' => '30',
]);
$response = $kernel->handle($request);
echo "Status: " . $response->getStatusCode() . "\n";
echo "Content: " . $response->getContent() . "\n";
