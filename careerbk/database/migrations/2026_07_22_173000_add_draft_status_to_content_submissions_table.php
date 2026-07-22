<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("ALTER TABLE content_submissions DROP CONSTRAINT IF EXISTS content_submissions_status_check;");
        DB::statement("ALTER TABLE content_submissions ADD CONSTRAINT content_submissions_status_check CHECK (status IN ('draft', 'pending', 'approved', 'rejected'));");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE content_submissions DROP CONSTRAINT IF EXISTS content_submissions_status_check;");
        DB::statement("ALTER TABLE content_submissions ADD CONSTRAINT content_submissions_status_check CHECK (status IN ('pending', 'approved', 'rejected'));");
    }
};
