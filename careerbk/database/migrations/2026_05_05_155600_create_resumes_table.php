<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('resumes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->onDelete('set null');
            $table->string('full_name');
            $table->string('email');
            $table->string('phone')->nullable();
            $table->string('location')->nullable();
            $table->string('job_title')->nullable();
            $table->text('summary')->nullable();
            $table->json('experience')->nullable(); // array of {company, role, from, to, description}
            $table->json('education')->nullable();  // array of {institution, degree, from, to}
            $table->json('skills')->nullable();     // array of strings
            $table->string('pdf_path')->nullable();
            $table->string('status')->default('pending'); // pending, processing, ready
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('resumes');
    }
};
