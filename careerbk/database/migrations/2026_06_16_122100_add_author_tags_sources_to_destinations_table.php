<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::table('destinations', function (Blueprint $table) {
            $table->unsignedBigInteger('author_id')->nullable();
            $table->json('tags')->nullable();
            $table->json('sources')->nullable();

            $table->foreign('author_id')->references('id')->on('authors')->onDelete('set null');
        });
    }

    public function down()
    {
        Schema::table('destinations', function (Blueprint $table) {
            $table->dropForeign(['author_id']);
            $table->dropColumn(['author_id', 'tags', 'sources']);
        });
    }
};
