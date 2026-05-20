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
        Schema::create('job_promotion_packages', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->decimal('price_ngn_per_day', 15, 2)->default(0);
            $table->decimal('price_usd_per_day', 10, 4)->default(0);
            $table->text('description')->nullable();
            $table->json('features')->nullable(); // e.g. email_blast, homepage_featured, advert_slot_placement
            $table->boolean('is_active')->default(true)->index();
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('job_promotion_packages');
    }
};
