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
        Schema::create('web_vital_logs', function (Blueprint $table) {
            $table->id();
            $table->string('name')->index(); // LCP, FID, CLS, etc.
            $table->float('value');
            $table->string('path')->index();
            $table->string('metric_id')->nullable();
            $table->timestamp('created_at')->nullable()->index();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('web_vital_logs');
    }
};
