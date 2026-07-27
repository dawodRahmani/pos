<?php

use App\Http\Controllers\ReportController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Reports module routes  —  OWNED BY PHASE 1 "Dashboard+Reports+Settings" AGENT (Agent D)
|--------------------------------------------------------------------------
| Required from routes/web.php inside the ['auth','verified'] group.
| Add report routes here (generate statement, download PDF).
| Do NOT edit routes/web.php or other modules' route files.
*/

Route::get('reports', [ReportController::class, 'index'])->name('reports.index');
Route::post('reports/generate', [ReportController::class, 'generate'])->name('reports.generate');
Route::get('reports/pdf', [ReportController::class, 'pdf'])->name('reports.pdf');
