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
        // 1. Drop existing HNSW index
        DB::statement('DROP INDEX IF EXISTS job_postings_vector_idx');

        // 2. Change column dimension to 768
        DB::statement('ALTER TABLE job_postings ALTER COLUMN vector_description TYPE vector(768)');

        // 3. Recreate HNSW index
        DB::statement('CREATE INDEX job_postings_vector_idx ON job_postings USING hnsw (vector_description vector_cosine_ops)');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS job_postings_vector_idx');
        DB::statement('ALTER TABLE job_postings ALTER COLUMN vector_description TYPE vector(1536)');
        DB::statement('CREATE INDEX job_postings_vector_idx ON job_postings USING hnsw (vector_description vector_cosine_ops)');
    }
};
