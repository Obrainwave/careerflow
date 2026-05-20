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
        Schema::create('advert_bookings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('advert_slot_id')->constrained()->onDelete('cascade');
            $table->foreignId('company_id')->nullable()->constrained()->onDelete('set null');
            $table->string('advertiser_name');
            $table->string('advertiser_email');
            $table->string('advertiser_phone')->nullable();
            $table->foreignId('transaction_id')->nullable()->constrained()->onDelete('set null');
            $table->string('media_file'); // Stores path to uploaded file/creative banner
            $table->string('media_url')->nullable(); // Redirect link for the ad
            $table->integer('days_purchased');
            $table->string('currency_paid', 3);
            $table->decimal('amount_paid', 15, 4);
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->string('status', 20)->default('pending_payment')->index(); // pending_payment, pending_review, active, rejected, expired
            $table->text('admin_notes')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('advert_bookings');
    }
};
