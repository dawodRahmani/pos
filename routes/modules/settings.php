<?php

use App\Http\Controllers\SettingsController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| App Settings module routes  —  OWNED BY PHASE 1 "Dashboard+Reports+Settings" AGENT (Agent D)
|--------------------------------------------------------------------------
| Business info / invoice defaults / notifications / mail (SMTP) tabs.
| NOTE: this is the business-settings module, distinct from routes/settings.php
| (account profile/security/appearance). Required from routes/web.php in the auth group.
| Add settings routes here (update business/invoices/mail/notifications, test mail).
| Do NOT edit routes/web.php or other modules' route files.
*/

Route::get('settings', [SettingsController::class, 'index'])->name('settings.index');
Route::put('settings/business', [SettingsController::class, 'updateBusiness'])->name('settings.business.update');
Route::post('settings/business/logo', [SettingsController::class, 'uploadLogo'])->name('settings.logo.upload');
Route::delete('settings/business/logo', [SettingsController::class, 'removeLogo'])->name('settings.logo.remove');
Route::put('settings/invoices', [SettingsController::class, 'updateInvoices'])->name('settings.invoices.update');
Route::put('settings/notifications', [SettingsController::class, 'updateNotifications'])->name('settings.notifications.update');
Route::put('settings/mail', [SettingsController::class, 'updateMail'])->name('settings.mail.update');
Route::post('settings/mail/test', [SettingsController::class, 'testMail'])->name('settings.mail.test');
Route::get('settings/export/{type}', [SettingsController::class, 'exportData'])
    ->whereIn('type', ['clients', 'invoices'])
    ->name('settings.data.export');

// Full database backup / restore — destructive, admins only.
Route::middleware('permission:settings.manage')->group(function () {
    Route::get('settings/backup', [SettingsController::class, 'downloadBackup'])->name('settings.backup');
    Route::post('settings/restore', [SettingsController::class, 'restoreBackup'])->name('settings.restore');
});
