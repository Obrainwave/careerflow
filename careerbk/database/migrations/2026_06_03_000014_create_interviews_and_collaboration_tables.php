<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('interviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('application_id')->constrained('job_applications')->onDelete('cascade');
            $table->foreignId('pipeline_stage_id')->constrained('pipeline_stages')->onDelete('cascade');
            $table->enum('type', ['external', 'physical', 'video_offline']);
            $table->timestamp('scheduled_at');
            $table->smallInteger('duration_minutes')->nullable();
            $table->string('meeting_link', 500)->nullable();
            $table->text('physical_address')->nullable();
            $table->text('notes')->nullable();
            $table->enum('status', ['scheduled', 'completed', 'cancelled', 'no_show'])->default('scheduled');
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('interview_interviewers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('interview_id')->constrained('interviews')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
        });

        Schema::create('company_interviewers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->timestamps();

            $table->unique(['company_id', 'user_id']);
        });

        Schema::create('application_notes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('application_id')->constrained('job_applications')->onDelete('cascade');
            $table->foreignId('author_id')->constrained('users')->onDelete('cascade');
            $table->text('body');
            $table->jsonb('tagged_user_ids')->nullable();
            $table->timestamps();
        });

        Schema::create('application_ratings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('application_id')->constrained('job_applications')->onDelete('cascade');
            $table->foreignId('rated_by')->constrained('users')->onDelete('cascade');
            $table->smallInteger('rating');
            $table->text('feedback')->nullable();
            $table->timestamps();

            $table->unique(['application_id', 'rated_by']);
        });

        Schema::create('offer_letters', function (Blueprint $table) {
            $table->id();
            $table->foreignId('application_id')->constrained('job_applications')->onDelete('cascade');
            $table->foreignId('issued_by')->constrained('users')->onDelete('cascade');
            $table->decimal('salary_offered', 15, 2)->nullable();
            $table->string('currency', 10)->nullable();
            $table->date('start_date')->nullable();
            $table->text('letter_body');
            $table->string('pdf_path', 500)->nullable();
            $table->enum('status', ['draft', 'issued', 'accepted', 'rejected'])->default('draft');
            $table->timestamp('candidate_response_at')->nullable();
            $table->timestamp('issued_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('offer_letters');
        Schema::dropIfExists('application_ratings');
        Schema::dropIfExists('application_notes');
        Schema::dropIfExists('company_interviewers');
        Schema::dropIfExists('interview_interviewers');
        Schema::dropIfExists('interviews');
    }
};
