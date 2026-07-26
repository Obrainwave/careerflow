<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('blog_visits', function (Blueprint $table) {
            $table->index('blog_post_id');
        });

        Schema::table('destination_visits', function (Blueprint $table) {
            $table->index('destination_id');
        });

        Schema::table('job_postings', function (Blueprint $table) {
            $table->index(['status', 'is_active', 'created_at']);
            $table->index(['is_active', 'promotion_ends_at']);
        });

        // Add pg_trgm extension if it doesn't exist
        DB::statement('CREATE EXTENSION IF NOT EXISTS pg_trgm');
        
        // Add GIN trigram indexes on destinations table for name and country
        DB::statement('CREATE INDEX IF NOT EXISTS destinations_name_trgm_idx ON destinations USING GIN (name gin_trgm_ops)');
        DB::statement('CREATE INDEX IF NOT EXISTS destinations_country_trgm_idx ON destinations USING GIN (country gin_trgm_ops)');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS destinations_name_trgm_idx');
        DB::statement('DROP INDEX IF EXISTS destinations_country_trgm_idx');

        Schema::table('job_postings', function (Blueprint $table) {
            $table->dropIndex(['status', 'is_active', 'created_at']);
            $table->dropIndex(['is_active', 'promotion_ends_at']);
        });

        Schema::table('destination_visits', function (Blueprint $table) {
            $table->dropIndex(['destination_id']);
        });

        Schema::table('blog_visits', function (Blueprint $table) {
            $table->dropIndex(['blog_post_id']);
        });
    }
};
