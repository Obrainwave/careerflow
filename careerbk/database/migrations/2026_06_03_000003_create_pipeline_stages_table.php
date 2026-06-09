<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pipeline_stages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pipeline_id')->constrained('recruitment_pipelines')->onDelete('cascade');
            $table->string('name', 150);
            $table->enum('type', [
                'application', 'review', 'quiz', 'coding', 'assignment',
                'interview', 'video_offline', 'approval', 'offer', 'custom'
            ]);
            $table->smallInteger('order');
            $table->enum('progression_mode', ['manual', 'automatic', 'hybrid'])->default('manual');
            $table->smallInteger('min_score')->nullable();
            $table->boolean('is_required')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pipeline_stages');
    }
};
