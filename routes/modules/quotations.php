<?php

use App\Http\Controllers\QuotationController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Quotations module routes
|--------------------------------------------------------------------------
| Required from routes/web.php inside the ['auth','verified'] group.
| Mirrors the Invoices module but persists to its own tables.
*/

Route::get('quotations', [QuotationController::class, 'index'])->name('quotations.index');
Route::get('quotations/create', [QuotationController::class, 'create'])->name('quotations.create');
Route::post('quotations', [QuotationController::class, 'store'])->name('quotations.store');
Route::get('quotations/{quotation}', [QuotationController::class, 'show'])->name('quotations.show');
Route::get('quotations/{quotation}/edit', [QuotationController::class, 'edit'])->name('quotations.edit');
Route::put('quotations/{quotation}', [QuotationController::class, 'update'])->name('quotations.update');
Route::delete('quotations/{quotation}', [QuotationController::class, 'destroy'])->name('quotations.destroy');
Route::patch('quotations/{quotation}/status', [QuotationController::class, 'updateStatus'])->name('quotations.status');
Route::post('quotations/{quotation}/convert', [QuotationController::class, 'convert'])->name('quotations.convert');
Route::get('quotations/{quotation}/pdf', [QuotationController::class, 'pdf'])->name('quotations.pdf');
Route::post('quotations/{quotation}/email', [QuotationController::class, 'email'])->name('quotations.email');
