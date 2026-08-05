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
        Schema::create('ad_codes', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('ad_type');
            $table->text('code');
            $table->string('position');
            $table->json('pages');
            $table->boolean('is_active')->default(false);
            $table->integer('priority')->default(0);
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ad_codes');
    }
};
