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
        Schema::create('blog_visits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('blog_post_id')->constrained('blog_posts')->onDelete('cascade');
            $table->string('session_id')->index();
            $table->string('visitor_ip')->nullable();
            $table->string('referrer')->nullable();
            $table->integer('read_duration')->default(0); // in seconds
            $table->boolean('bounce')->default(true);
            $table->boolean('ad_clicked')->default(false);
            $table->decimal('ad_revenue', 8, 4)->default(0);
            $table->timestamps();

            $table->index(['created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('blog_visits');
    }
};
