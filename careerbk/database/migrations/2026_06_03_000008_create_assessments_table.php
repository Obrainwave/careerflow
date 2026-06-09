<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assessments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->onDelete('cascade');
            $table->foreignId('pipeline_stage_id')->nullable()->constrained('pipeline_stages')->onDelete('set null');
            $table->string('title', 200);
            $table->enum('type', ['quiz', 'coding', 'assignment']);
            $table->text('description')->nullable();
            $table->text('instructions')->nullable();
            $table->smallInteger('time_limit_minutes')->nullable();
            $table->smallInteger('max_attempts')->default(1);
            $table->smallInteger('question_count')->nullable();
            $table->smallInteger('pass_score')->nullable();
            $table->enum('proctoring_mode', ['disabled', 'snapshot', 'video'])->default('disabled');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assessments');
    }
};
