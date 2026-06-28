<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('assessments', function (Blueprint $table) {
            if (!Schema::hasColumn('assessments', 'is_preparation')) {
                $table->boolean('is_preparation')->default(false)->after('type');
            }
            if (!Schema::hasColumn('assessments', 'show_detailed_results')) {
                $table->boolean('show_detailed_results')->default(false)->after('show_result_summary');
            }
            $table->foreignId('company_id')->nullable()->change();
        });

        Schema::table('candidate_attempts', function (Blueprint $table) {
            $table->foreignId('application_id')->nullable()->change();
            if (!Schema::hasColumn('candidate_attempts', 'user_id')) {
                $table->foreignId('user_id')->nullable()->after('application_id')->constrained('users')->onDelete('cascade');
            }
        });
    }

    public function down(): void
    {
        Schema::table('candidate_attempts', function (Blueprint $table) {
            if (Schema::hasColumn('candidate_attempts', 'user_id')) {
                $table->dropForeign(['user_id']);
                $table->dropColumn('user_id');
            }
        });

        Schema::table('assessments', function (Blueprint $table) {
            if (Schema::hasColumn('assessments', 'show_detailed_results')) {
                $table->dropColumn('show_detailed_results');
            }
            if (Schema::hasColumn('assessments', 'is_preparation')) {
                $table->dropColumn('is_preparation');
            }
        });
    }
};
