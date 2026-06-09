<?php
require_once '/var/www/html/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$company = App\Models\Company::first();
$sub = App\Models\CompanySubscription::where('company_id', $company->id)->first();
if ($sub) {
    $sub->pricing_plan_id = 3;
    $sub->save();
    echo "Fixed plan to Enterprise.";
} else {
    echo "No subscription found.";
}
