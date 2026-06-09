<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assessment_selected_questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('assessment_id')->constrained('assessments')->onDelete('cascade');
            $table->foreignId('question_id')->constrained('assessment_questions')->onDelete('cascade');
            
            $table->unique(['assessment_id', 'question_id'], 'ass_sel_qs_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assessment_selected_questions');
    }
};
