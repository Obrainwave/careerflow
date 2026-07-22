<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('content_submissions', function (Blueprint $table) {
            $table->json('tags')->nullable()->after('similarity_results');
        });
    }

    public function down(): void
    {
        Schema::table('content_submissions', function (Blueprint $table) {
            $table->dropColumn('tags');
        });
    }
};
