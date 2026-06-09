<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assessment_questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('question_group_id')->constrained('question_groups')->onDelete('cascade');
            $table->foreignId('company_id')->nullable()->constrained('companies')->onDelete('cascade');
            $table->boolean('is_global')->default(false);
            $table->enum('type', [
                'multiple_choice', 'multiple_select', 'true_false',
                'short_answer', 'essay', 'coding_challenge'
            ]);
            $table->text('prompt');
            $table->jsonb('options')->nullable();
            $table->jsonb('correct_answer')->nullable();
            $table->text('explanation')->nullable();
            $table->smallInteger('score')->default(2);
            $table->enum('difficulty', ['easy', 'medium', 'hard'])->default('medium');
            $table->string('language', 30)->nullable();
            $table->text('starter_code')->nullable();
            $table->boolean('is_archived')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assessment_questions');
    }
};
