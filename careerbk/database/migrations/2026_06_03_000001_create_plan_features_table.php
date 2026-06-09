<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('plan_features', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pricing_plan_id')->constrained('pricing_plans')->onDelete('cascade');
            $table->string('key', 100);
            $table->string('value', 255);
            $table->timestamps();

            $table->unique(['pricing_plan_id', 'key']);
        });

        // Data migration
        $plans = DB::table('pricing_plans')->get();
        foreach ($plans as $plan) {
            if ($plan->features) {
                $features = json_decode($plan->features, true);
                if (is_array($features)) {
                    foreach ($features as $key => $value) {
                        // Cast boolean to string "true"/"false"
                        if (is_bool($value)) {
                            $valueStr = $value ? 'true' : 'false';
                        } else {
                            $valueStr = (string)$value;
                        }
                        
                        DB::table('plan_features')->insert([
                            'pricing_plan_id' => $plan->id,
                            'key' => $key,
                            'value' => $valueStr,
                            'created_at' => now(),
                            'updated_at' => now(),
                        ]);
                    }
                }
            }
        }

        Schema::table('pricing_plans', function (Blueprint $table) {
            $table->dropColumn('features');
        });
    }

    public function down(): void
    {
        Schema::table('pricing_plans', function (Blueprint $table) {
            $table->json('features')->nullable();
        });

        $features = DB::table('plan_features')->get();
        $plans = [];
        foreach ($features as $feature) {
            $val = $feature->value;
            if ($val === 'true') $val = true;
            elseif ($val === 'false') $val = false;
            elseif (is_numeric($val)) $val = $val + 0;
            
            $plans[$feature->pricing_plan_id][$feature->key] = $val;
        }

        foreach ($plans as $planId => $feats) {
            DB::table('pricing_plans')
                ->where('id', $planId)
                ->update(['features' => json_encode($feats)]);
        }

        Schema::dropIfExists('plan_features');
    }
};
