<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('inventory_items', function (Blueprint $table) {
            if (! Schema::hasColumn('inventory_items', 'description')) {
                $table->text('description')->nullable()->after('name');
            }
            if (! Schema::hasColumn('inventory_items', 'category_id')) {
                $table->foreignId('category_id')->nullable();
            }
            if (! Schema::hasColumn('inventory_items', 'quantity')) {
                $table->decimal('quantity', 12, 2)->default(0);
            }
            if (! Schema::hasColumn('inventory_items', 'min_quantity')) {
                $table->decimal('min_quantity', 12, 2)->default(0);
            }
            if (! Schema::hasColumn('inventory_items', 'price')) {
                $table->decimal('price', 12, 2)->default(0);
            }
            if (! Schema::hasColumn('inventory_items', 'supplier_id')) {
                $table->foreignId('supplier_id')->nullable();
            }
            if (! Schema::hasColumn('inventory_items', 'location')) {
                $table->string('location')->nullable();
            }
            if (! Schema::hasColumn('inventory_items', 'notes')) {
                $table->text('notes')->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('inventory_items', function (Blueprint $table) {
            foreach (['description', 'category_id', 'quantity', 'min_quantity', 'price', 'supplier_id', 'location', 'notes'] as $column) {
                if (Schema::hasColumn('inventory_items', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
