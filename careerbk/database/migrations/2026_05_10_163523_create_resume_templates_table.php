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
        Schema::create('resume_templates', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->text('description')->nullable();
            $table->string('thumbnail')->nullable();
            
            $table->longText('html_content'); // Mustache formatted HTML
            $table->longText('css_content')->nullable(); // Template CSS
            
            $table->json('metadata')->nullable(); // Config (primary_color, supports_photo, etc.)
            
            $table->integer('version')->default(1);
            $table->foreignId('parent_id')->nullable()->constrained('resume_templates')->nullOnDelete();
            
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('resume_templates');
    }
};
