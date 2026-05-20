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
        Schema::table('blog_posts', function (Blueprint $table) {
            $table->string('source_url')->nullable()->after('slug');
            $table->string('author_name')->nullable()->after('source_url');
            $table->text('excerpt')->nullable()->after('content');
            $table->json('metadata')->nullable()->after('excerpt');
            $table->string('source_type')->default('internal')->index()->after('metadata');
            $table->string('status')->default('draft')->index()->after('is_active');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('blog_posts', function (Blueprint $table) {
            $table->dropColumn(['source_url', 'author_name', 'excerpt', 'metadata', 'source_type', 'status']);
        });
    }
};
