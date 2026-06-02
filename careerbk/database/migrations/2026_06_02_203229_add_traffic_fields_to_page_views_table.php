<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('page_views', function (Blueprint $table) {
            $table->string('source')->nullable()->after('referrer');
            $table->string('medium')->nullable()->after('source');
            $table->string('campaign')->nullable()->after('medium');
        });
    }

    public function down(): void
    {
        Schema::table('page_views', function (Blueprint $table) {
            $table->dropColumn(['source', 'medium', 'campaign']);
        });
    }
};
