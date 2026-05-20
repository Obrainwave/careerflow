<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('pricing_plans', function (Blueprint $table) {
            $table->string('plan_type', 20)->default('subscription')->index();
            $table->boolean('is_default')->default(false)->index();
            $table->integer('sort_order')->default(0);
            $table->decimal('price_ngn', 15, 2)->default(0);
            $table->decimal('price_usd', 10, 4)->default(0);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('pricing_plans', function (Blueprint $table) {
            $table->dropColumn(['plan_type', 'is_default', 'sort_order', 'price_ngn', 'price_usd']);
        });
    }
};
