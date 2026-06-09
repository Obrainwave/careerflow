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
        // First we drop the column and recreate it, or use DB statement for enum alter
        // In Postgres, Laravel creates a check constraint for enums, usually named {table}_{column}_check
        try {
            \Illuminate\Support\Facades\DB::statement("ALTER TABLE assessments DROP CONSTRAINT IF EXISTS assessments_proctoring_mode_check");
        } catch (\Exception $e) {}
        
        \Illuminate\Support\Facades\DB::statement("ALTER TABLE assessments ADD CONSTRAINT assessments_proctoring_mode_check CHECK (proctoring_mode::text = ANY (ARRAY['disabled'::character varying, 'tabs'::character varying, 'snapshot'::character varying, 'video'::character varying]::text[]))");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        \Illuminate\Support\Facades\DB::statement("ALTER TABLE assessments MODIFY proctoring_mode ENUM('disabled', 'snapshot', 'video') DEFAULT 'disabled'");
    }
};
