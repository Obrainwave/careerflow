<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('candidate_attempts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('application_id')->constrained('job_applications')->onDelete('cascade');
            $table->foreignId('assessment_id')->constrained('assessments')->onDelete('cascade');
            $table->smallInteger('attempt_number')->default(1);
            $table->enum('status', ['pending', 'in_progress', 'submitted', 'graded', 'expired']);
            $table->timestamp('started_at')->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->decimal('score', 5, 2)->nullable();
            $table->boolean('passed')->nullable();
            $table->jsonb('grading_metadata')->nullable();
            $table->unsignedBigInteger('proctoring_session_id')->nullable();
            $table->timestamps();
        });

        Schema::create('attempt_answers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('attempt_id')->constrained('candidate_attempts')->onDelete('cascade');
            $table->foreignId('question_id')->constrained('assessment_questions')->onDelete('cascade');
            $table->jsonb('answer')->nullable();
            $table->text('code_output')->nullable();
            $table->integer('execution_time_ms')->nullable();
            $table->integer('memory_used_kb')->nullable();
            $table->boolean('is_correct')->nullable();
            $table->decimal('score', 5, 2)->nullable();
            $table->timestamps();
        });

        Schema::create('proctoring_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('attempt_id')->constrained('candidate_attempts')->onDelete('cascade');
            $table->enum('mode', ['snapshot', 'video']);
            $table->string('storage_disk', 20)->default('local');
            $table->timestamps();
        });

        Schema::table('candidate_attempts', function (Blueprint $table) {
            $table->foreign('proctoring_session_id')->references('id')->on('proctoring_sessions')->onDelete('set null');
        });

        Schema::create('proctoring_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('session_id')->constrained('proctoring_sessions')->onDelete('cascade');
            $table->enum('event_type', [
                'snapshot', 'video_chunk', 'tab_switch', 'window_blur', 'camera_disconnect', 'mic_disconnect'
            ]);
            $table->string('file_path', 500)->nullable();
            $table->jsonb('metadata')->nullable();
            $table->timestamp('occurred_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('proctoring_events');
        Schema::table('candidate_attempts', function (Blueprint $table) {
            $table->dropForeign(['proctoring_session_id']);
        });
        Schema::dropIfExists('proctoring_sessions');
        Schema::dropIfExists('attempt_answers');
        Schema::dropIfExists('candidate_attempts');
    }
};
