<?php

use App\Http\Controllers\Settings\ProfileController;
use App\Http\Controllers\Settings\RestaurantController;
use App\Http\Controllers\Settings\SecurityController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth'])->group(function () {
    Route::get('settings/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('settings/profile', [ProfileController::class, 'update'])->name('profile.update');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::delete('settings/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::get('settings/security', [SecurityController::class, 'edit'])->name('security.edit');

    Route::put('settings/password', [SecurityController::class, 'update'])
        ->middleware('throttle:6,1')
        ->name('user-password.update');

    Route::inertia('settings/appearance', 'settings/appearance')->name('appearance.edit');
    Route::get('settings/restaurant', [RestaurantController::class, 'edit'])->name('restaurant.edit');
    Route::post('settings/logo', [RestaurantController::class, 'uploadLogo'])->name('restaurant.logo');
    Route::delete('settings/logo', [RestaurantController::class, 'removeLogo'])->name('restaurant.logo.remove');
});
