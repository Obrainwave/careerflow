<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);

$user = \App\Models\User::first();

$request = Illuminate\Http\Request::create('/api/advert-slots/book', 'POST', [
    'advert_slot_id' => 1,
    'advertiser_name' => 'Test User',
    'advertiser_email' => 'test@example.com',
    'days_purchased' => '30',
]);
$request->setUserResolver(function() use ($user) { return $user; });
Auth::login($user);

$response = $kernel->handle($request);
echo "Status: " . $response->getStatusCode() . "\n";
echo "Content: " . $response->getContent() . "\n";
