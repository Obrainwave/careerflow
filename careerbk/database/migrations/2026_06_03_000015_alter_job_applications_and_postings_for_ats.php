<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('job_postings', function (Blueprint $table) {
            $table->foreignId('pipeline_id')->nullable()->constrained('recruitment_pipelines')->onDelete('set null');
            $table->jsonb('pipeline_snapshot')->nullable();
        });

        Schema::table('job_applications', function (Blueprint $table) {
            $table->dropColumn('stage');
            $table->foreignId('pipeline_stage_id')->nullable()->constrained('pipeline_stages')->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::table('job_applications', function (Blueprint $table) {
            $table->dropForeign(['pipeline_stage_id']);
            $table->dropColumn('pipeline_stage_id');
            $table->string('stage', 50)->default('applied');
        });

        Schema::table('job_postings', function (Blueprint $table) {
            $table->dropForeign(['pipeline_id']);
            $table->dropColumn('pipeline_id');
            $table->dropColumn('pipeline_snapshot');
        });
    }
};
