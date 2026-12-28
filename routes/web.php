<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\BudgetController;
use App\Http\Controllers\ExpenseController;
use App\Http\Controllers\HomeController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function () {
    Route::get('/masuk', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/masuk', [AuthController::class, 'login'])->middleware('throttle:10,1')->name('login.store');
    Route::get('/daftar', [AuthController::class, 'showRegister'])->name('register');
    Route::post('/daftar', [AuthController::class, 'register'])->middleware('throttle:10,1')->name('register.store');
});

Route::middleware('auth')->group(function () {
    Route::get('/', HomeController::class)->name('home');
    Route::post('/keluar', [AuthController::class, 'logout'])->name('logout');

    Route::post('/anggaran', [BudgetController::class, 'save'])->name('budget.save');
    Route::post('/anggaran/hari-ini', [BudgetController::class, 'override'])->name('budget.override');
    Route::delete('/anggaran/hari-ini', [BudgetController::class, 'resetOverride'])->name('budget.override.reset');

    Route::resource('pengeluaran', ExpenseController::class)
        ->parameters(['pengeluaran' => 'expense'])
        ->names('expenses')
        ->only(['store', 'edit', 'update', 'destroy']);
});
