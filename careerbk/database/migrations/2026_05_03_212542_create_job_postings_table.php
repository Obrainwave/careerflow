<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        DB::statement('CREATE EXTENSION IF NOT EXISTS vector');

        Schema::create('job_postings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->constrained()->onDelete('cascade');
            $table->foreignId('company_id')->constrained()->onDelete('cascade');
            $table->string('title');
            $table->string('slug')->unique();
            $table->text('description');
            $table->json('salary_metadata')->nullable(); // min, max, currency, period
            $table->boolean('is_active')->default(true)->index();
            $table->boolean('is_pinned')->default(false)->index();
            $table->timestamps();

            // pgvector column and HNSW index will be added via raw statement for precision
        });

        DB::statement('ALTER TABLE job_postings ADD COLUMN vector_description vector(1536)');
        DB::statement('CREATE INDEX job_postings_vector_idx ON job_postings USING hnsw (vector_description vector_cosine_ops)');
        DB::statement('CREATE INDEX job_postings_fulltext_idx ON job_postings USING GIN (to_tsvector(\'english\', title || \' \' || description))');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('job_postings');
    }
};
