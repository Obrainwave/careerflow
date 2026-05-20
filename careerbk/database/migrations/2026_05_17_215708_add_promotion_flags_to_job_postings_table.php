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
        Schema::table('job_postings', function (Blueprint $table) {
            $table->boolean('is_promoted')->default(false)->index();
            $table->boolean('is_homepage_featured')->default(false)->index();
            $table->boolean('is_advert_placed')->default(false)->index();
            $table->timestamp('promotion_ends_at')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('job_postings', function (Blueprint $table) {
            $table->dropColumn(['is_promoted', 'is_homepage_featured', 'is_advert_placed', 'promotion_ends_at']);
        });
    }
};
