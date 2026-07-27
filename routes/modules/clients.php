<?php

use App\Http\Controllers\ClientController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Clients module routes  —  OWNED BY PHASE 1 "Clients + Email" AGENT (Agent B)
|--------------------------------------------------------------------------
| Required from routes/web.php inside the ['auth','verified'] group.
| Add every client route you need here (store/update/destroy/email/marketing-email).
| Do NOT edit routes/web.php or other modules' route files.
*/

Route::get('clients', [ClientController::class, 'index'])->name('clients.index');
Route::post('clients', [ClientController::class, 'store'])->name('clients.store');
Route::put('clients/{client}', [ClientController::class, 'update'])->name('clients.update');
Route::delete('clients/{client}', [ClientController::class, 'destroy'])->name('clients.destroy');
Route::post('clients/{client}/email', [ClientController::class, 'email'])->name('clients.email');
Route::post('clients/marketing-email', [ClientController::class, 'marketingEmail'])->name('clients.marketing-email');
