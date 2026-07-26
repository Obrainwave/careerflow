<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('content_submissions', 'tags')) {
            Schema::table('content_submissions', function (Blueprint $table) {
                $table->json('tags')->nullable()->after('similarity_results');
            });
        }
    }

    public function down(): void
    {
        Schema::table('content_submissions', function (Blueprint $table) {
            $table->dropColumn('tags');
        });
    }
};
