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
        Schema::table('job_applications', function (Blueprint $table) {
            $table->integer('keyword_score')->nullable();
            $table->integer('ai_score')->nullable();
            $table->string('ai_recommendation')->nullable();
            $table->text('ai_summary')->nullable();
            $table->json('ai_strengths')->nullable();
            $table->json('ai_concerns')->nullable();
            $table->timestamp('ai_scored_at')->nullable();
            $table->string('ai_status')->default('pending');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('job_applications', function (Blueprint $table) {
            $table->dropColumn([
                'keyword_score',
                'ai_score',
                'ai_recommendation',
                'ai_summary',
                'ai_strengths',
                'ai_concerns',
                'ai_scored_at',
                'ai_status'
            ]);
        });
    }
};
