<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('author_topic_selections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('author_id')->constrained('authors')->cascadeOnDelete();
            $table->foreignId('topic_id')->constrained('author_topics')->cascadeOnDelete();
            $table->enum('status', ['active', 'completed'])->default('active');
            $table->timestamp('selected_at')->useCurrent();
            $table->timestamps();

            $table->unique(['author_id', 'topic_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('author_topic_selections');
    }
};
