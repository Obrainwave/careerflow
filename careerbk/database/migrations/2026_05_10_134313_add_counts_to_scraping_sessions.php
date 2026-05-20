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
        Schema::table('scraping_sessions', function (Blueprint $table) {
            $table->integer('successful_targets')->default(0)->after('processed_targets');
            $table->integer('failed_targets')->default(0)->after('successful_targets');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('scraping_sessions', function (Blueprint $table) {
            $table->dropColumn(['successful_targets', 'failed_targets']);
        });
    }
};
