<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('author_qualified_views', function (Blueprint $table) {
            $table->id();
            $table->foreignId('blog_post_id')->constrained('blog_posts')->cascadeOnDelete();
            $table->foreignId('author_id')->constrained('authors')->cascadeOnDelete();
            $table->string('visitor_fingerprint');
            $table->string('visitor_ip')->nullable();
            $table->boolean('is_qualified')->default(false);
            $table->timestamp('qualified_at')->nullable();
            $table->integer('read_seconds')->default(0);
            $table->decimal('scroll_depth', 5, 2)->default(0);
            $table->timestamp('earnings_processed_at')->nullable();
            $table->boolean('is_flagged')->default(false);
            $table->string('flag_reason')->nullable();
            $table->timestamps();

            $table->index(['visitor_fingerprint', 'blog_post_id']);
            $table->index(['created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('author_qualified_views');
    }
};
