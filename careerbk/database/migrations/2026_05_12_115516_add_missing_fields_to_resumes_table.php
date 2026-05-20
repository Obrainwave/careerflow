<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('resumes', function (Blueprint $table) {
            $table->string('website')->nullable()->after('location');
            $table->json('projects')->nullable()->after('skills');
            $table->json('certifications')->nullable()->after('projects');
            $table->json('languages')->nullable()->after('certifications');
            $table->json('references')->nullable()->after('languages');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('resumes', function (Blueprint $table) {
            $table->dropColumn(['website', 'projects', 'certifications', 'languages', 'references']);
        });
    }
};
