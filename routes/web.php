<?php

use App\Http\Controllers\AccountingController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\ExpenseController;
use App\Http\Controllers\Inventory\InventoryDashboardController;
use App\Http\Controllers\Inventory\InventoryItemController;
use App\Http\Controllers\Inventory\PurchaseOrderController;
use App\Http\Controllers\Inventory\StockTransactionController;
use App\Http\Controllers\Inventory\SupplierController;
use App\Http\Controllers\PermissionController;
use App\Http\Controllers\RoleController;
use App\Http\Controllers\SalaryController;
use App\Http\Controllers\UserController;
use App\Services\InventoryService;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::redirect('/', '/login')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {

    // Dashboard — accessible to all authenticated users
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');

    // ── Per-module route files (each owned by one Phase 1 agent) ──
    require __DIR__.'/modules/invoices.php';   // Agent A: Invoices
    require __DIR__.'/modules/quotations.php'; // Quotations (mirrors Invoices)
    require __DIR__.'/modules/clients.php';    // Agent B: Clients + Email
    require __DIR__.'/modules/reports.php';    // Agent D: Reports
    require __DIR__.'/modules/settings.php';   // Agent D: Business Settings

    // ── Users ──────────────────────────────────────────────────
    Route::middleware('permission:users.view')->group(function () {
        Route::get('users', [UserController::class, 'index'])->name('users.index');
        Route::post('users', [UserController::class, 'store'])->middleware('permission:users.create')->name('users.store');
        Route::put('users/{user}', [UserController::class, 'update'])->middleware('permission:users.edit')->name('users.update');
        Route::delete('users/{user}', [UserController::class, 'destroy'])->middleware('permission:users.delete')->name('users.destroy');
        Route::patch('users/{user}/toggle-active', [UserController::class, 'toggleActive'])->middleware('permission:users.edit')->name('users.toggle-active');
    });

    // ── Roles & Permissions ────────────────────────────────────
    Route::middleware('permission:settings.manage')->group(function () {
        Route::get('roles', [RoleController::class, 'index'])->name('roles.index');
        Route::post('roles', [RoleController::class, 'store'])->name('roles.store');
        Route::put('roles/{role}', [RoleController::class, 'update'])->name('roles.update');
        Route::delete('roles/{role}', [RoleController::class, 'destroy'])->name('roles.destroy');
        Route::patch('roles/{role}/permissions', [RoleController::class, 'syncPermissions'])->name('roles.permissions');
        Route::get('permissions', [PermissionController::class, 'index'])->name('permissions.index');
    });

    // ── Expenses ───────────────────────────────────────────────
    Route::middleware('permission:expenses.view')->group(function () {
        Route::get('expenses', [ExpenseController::class, 'index'])->name('expenses.index');
        Route::post('expenses', [ExpenseController::class, 'store'])->middleware('permission:expenses.create')->name('expenses.store');
        Route::post('expenses/categories', [ExpenseController::class, 'storeCategory'])->middleware('permission:expenses.create')->name('expenses.categories.store');
        Route::patch('expenses/{expense}', [ExpenseController::class, 'update'])->middleware('permission:expenses.edit')->name('expenses.update');
        Route::delete('expenses/{expense}', [ExpenseController::class, 'destroy'])->middleware('permission:expenses.delete')->name('expenses.destroy');
    });

    // ── Employees (dormant — hidden from sidebar) ──────────────
    Route::middleware('permission:employees.view')->group(function () {
        Route::get('employees', [EmployeeController::class, 'index'])->name('employees.index');
        Route::post('employees', [EmployeeController::class, 'store'])->middleware('permission:employees.create')->name('employees.store');
        Route::patch('employees/{employee}', [EmployeeController::class, 'update'])->middleware('permission:employees.edit')->name('employees.update');
        Route::delete('employees/{employee}', [EmployeeController::class, 'destroy'])->middleware('permission:employees.delete')->name('employees.destroy');
        Route::get('employees/{employee}/salary', [EmployeeController::class, 'salary'])->name('employees.salary');
    });

    // ── Salaries (dormant — hidden from sidebar) ───────────────
    Route::middleware('permission:salaries.view')->group(function () {
        Route::get('salaries', [SalaryController::class, 'index'])->name('salaries.index');
        Route::post('salaries', [SalaryController::class, 'store'])->middleware('permission:salaries.create')->name('salaries.store');
        Route::patch('salaries/{salary}', [SalaryController::class, 'update'])->middleware('permission:salaries.edit')->name('salaries.update');
        Route::delete('salaries/{salary}', [SalaryController::class, 'destroy'])->middleware('permission:salaries.delete')->name('salaries.destroy');
        Route::patch('salaries/{salary}/pay', [SalaryController::class, 'markAsPaid'])->middleware('permission:salaries.edit')->name('salaries.pay');
    });

    // ── Accounting (dormant — hidden from sidebar) ─────────────
    Route::middleware('permission:finance.view')->group(function () {
        Route::get('accounting', [AccountingController::class, 'index'])->name('accounting.index');
        Route::post('accounting/fund', [AccountingController::class, 'addFund'])->name('accounting.fund');
    });

    // ── Inventory (parts) ──────────────────────────────────────
    Route::middleware('permission:inventory.view')->group(function () {
        Route::get('inventory', [InventoryDashboardController::class, 'index'])->name('inventory.index');

        Route::get('inventory/items', [InventoryItemController::class, 'index'])->name('inventory.items');
        Route::post('inventory/items', [InventoryItemController::class, 'store'])->middleware('permission:inventory.create')->name('inventory.items.store');
        Route::post('inventory/categories', [InventoryItemController::class, 'storeCategory'])->middleware('permission:inventory.create')->name('inventory.categories.store');
        Route::post('inventory/units', [InventoryItemController::class, 'storeUnit'])->middleware('permission:inventory.create')->name('inventory.units.store');
        Route::patch('inventory/items/{inventoryItem}', [InventoryItemController::class, 'update'])->middleware('permission:inventory.edit')->name('inventory.items.update');
        Route::delete('inventory/items/{inventoryItem}', [InventoryItemController::class, 'destroy'])->middleware('permission:inventory.delete')->name('inventory.items.destroy');

        Route::get('inventory/transactions', [StockTransactionController::class, 'index'])->name('inventory.transactions');
        Route::post('inventory/transactions', [StockTransactionController::class, 'store'])->middleware('permission:inventory.create')->name('inventory.transactions.store');

        Route::get('inventory/alerts', function () {
            $alerts = InventoryService::getAlerts();

            return Inertia::render('inventory/alerts', ['alerts' => $alerts]);
        })->name('inventory.alerts');

        Route::get('inventory/suppliers', [SupplierController::class, 'index'])->name('inventory.suppliers');
        Route::post('inventory/suppliers', [SupplierController::class, 'store'])->middleware('permission:inventory.create')->name('inventory.suppliers.store');
        Route::patch('inventory/suppliers/{supplier}', [SupplierController::class, 'update'])->middleware('permission:inventory.edit')->name('inventory.suppliers.update');
        Route::delete('inventory/suppliers/{supplier}', [SupplierController::class, 'destroy'])->middleware('permission:inventory.delete')->name('inventory.suppliers.destroy');

        Route::get('inventory/purchase-orders', [PurchaseOrderController::class, 'index'])->name('inventory.purchase-orders');
        Route::post('inventory/purchase-orders', [PurchaseOrderController::class, 'store'])->middleware('permission:inventory.create')->name('inventory.purchase-orders.store');
        Route::patch('inventory/purchase-orders/{purchaseOrder}', [PurchaseOrderController::class, 'update'])->middleware('permission:inventory.edit')->name('inventory.purchase-orders.update');
        Route::delete('inventory/purchase-orders/{purchaseOrder}', [PurchaseOrderController::class, 'destroy'])->middleware('permission:inventory.delete')->name('inventory.purchase-orders.destroy');
        Route::patch('inventory/purchase-orders/{purchaseOrder}/arrive', [PurchaseOrderController::class, 'markArrived'])->middleware('permission:inventory.edit')->name('inventory.purchase-orders.arrive');
    });
});

require __DIR__.'/settings.php';
