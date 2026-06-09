<?php
require_once '/var/www/html/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$company = App\Models\Company::first();
$subService = app(App\Services\SubscriptionService::class);
$sub = $subService->getActiveSubscription($company);
$sub->load('pricingPlan');

file_put_contents('/var/www/html/test_sub.json', json_encode(['subscription' => $sub]));
echo "Done.";
