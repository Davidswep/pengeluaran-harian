<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Remove pre-auth single-user rows that have no owner.
        DB::table('expenses')->delete();
        DB::table('budgets')->delete();

        Schema::table('budgets', function (Blueprint $table) {
            $table->foreignId('user_id')->after('id')->unique()->constrained()->cascadeOnDelete();
        });

        Schema::table('expenses', function (Blueprint $table) {
            $table->foreignId('user_id')->after('id')->constrained()->cascadeOnDelete();
            $table->index(['user_id', 'spent_on']);
        });
    }

    public function down(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            $table->dropIndex(['user_id', 'spent_on']);
            $table->dropConstrainedForeignId('user_id');
        });

        Schema::table('budgets', function (Blueprint $table) {
            $table->dropUnique(['user_id']);
            $table->dropConstrainedForeignId('user_id');
        });
    }
};
