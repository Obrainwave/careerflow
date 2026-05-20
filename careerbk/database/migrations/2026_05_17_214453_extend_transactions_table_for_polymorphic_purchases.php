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
        Schema::table('transactions', function (Blueprint $table) {
            // Drop foreign keys first to allow changing nullability
            $table->dropForeign(['pricing_plan_id']);
            $table->dropForeign(['company_id']);
        });

        Schema::table('transactions', function (Blueprint $table) {
            // Modify nullability
            $table->unsignedBigInteger('pricing_plan_id')->nullable()->change();
            $table->unsignedBigInteger('company_id')->nullable()->change();

            // Re-apply foreign keys with cascade onDelete/set null
            $table->foreign('pricing_plan_id')->references('id')->on('pricing_plans')->onDelete('cascade');
            $table->foreign('company_id')->references('id')->on('companies')->onDelete('cascade');

            // Add polymorphic columns
            $table->nullableMorphs('transactionable');

            // Add dual currency amount columns
            $table->decimal('amount_ngn', 15, 2)->nullable();
            $table->decimal('amount_usd', 10, 4)->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropMorphs('transactionable');
            $table->dropColumn(['amount_ngn', 'amount_usd']);
        });
    }
};
