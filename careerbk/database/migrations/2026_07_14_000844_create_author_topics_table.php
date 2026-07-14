<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('author_topics', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->constrained('categories')->cascadeOnDelete();
            $table->string('topic');
            $table->text('description');
            $table->decimal('amount', 8, 2);
            $table->integer('author_limit');
            $table->integer('min_words');
            $table->decimal('accepted_plagiarism_percentage', 5, 2);
            $table->decimal('views_amount_per_100', 8, 2);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('author_topics');
    }
};
