<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('business_settings', function (Blueprint $table) {
            $table->id();
            $table->string('business_name')->nullable();
            $table->string('contact_number')->nullable();
            $table->text('address')->nullable();
            $table->decimal('default_tax_rate', 5, 2)->default(0);
            $table->string('invoice_prefix')->default('INV-');
            $table->text('default_payment_terms')->nullable();
            $table->text('default_invoice_notes')->nullable();
            $table->json('notification_prefs')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('business_settings');
    }
};
