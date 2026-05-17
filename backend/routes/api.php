<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\DistributorController;
use App\Http\Controllers\Api\ItemController;
use App\Http\Controllers\Api\StockInController;
use App\Http\Controllers\Api\SaleController;
use App\Http\Controllers\Api\ReportController;

// Rute publik untuk akses masuk aplikasi
Route::get('/test', function() {
    return response()->json(['message' => 'Backend is working!']);
});

Route::post('/login', [AuthController::class, 'login']);

// Grup rute yang wajib login (membutuhkan token yang valid)
        Route::get('/sales', [SaleController::class, 'index']);
Route::middleware('auth:sanctum')->group(function () {

    // Rute autentikasi lanjutan
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::middleware('role:admin,kasir')->group(function () {

        // Dashboard
        Route::get('/dashboard', [ReportController::class, 'dashboard']);

        // Item hanya GET supaya kasir bisa memilih barang saat input sales
        Route::get('/items', [ItemController::class, 'index']);
        Route::get('/items/{item}', [ItemController::class, 'show']);

        // Sales / transaksi barang keluar
        Route::post('/sales', [SaleController::class, 'store']);
        Route::get('/sales/{sale}', [SaleController::class, 'show']);
        Route::put('/sales/{sale}', [SaleController::class, 'update']);
        Route::delete('/sales/{sale}', [SaleController::class, 'destroy']);

        // Summary
        Route::get('/reports/summary', [ReportController::class, 'summary']);
    });

    Route::middleware('role:admin')->group(function () {

        // Categories
        Route::get('/categories', [CategoryController::class, 'index']);
        Route::post('/categories', [CategoryController::class, 'store']);
        Route::get('/categories/{category}', [CategoryController::class, 'show']);
        Route::put('/categories/{category}', [CategoryController::class, 'update']);
        Route::delete('/categories/{category}', [CategoryController::class, 'destroy']);

        // Distributors
        Route::get('/distributors', [DistributorController::class, 'index']);
        Route::post('/distributors', [DistributorController::class, 'store']);
        Route::get('/distributors/{distributor}', [DistributorController::class, 'show']);
        Route::put('/distributors/{distributor}', [DistributorController::class, 'update']);
        Route::delete('/distributors/{distributor}', [DistributorController::class, 'destroy']);

        // Items khusus tambah, edit, hapus hanya admin
        Route::post('/items', [ItemController::class, 'store']);
        Route::put('/items/{item}', [ItemController::class, 'update']);
        Route::delete('/items/{item}', [ItemController::class, 'destroy']);

        // Stock In / barang masuk
        Route::get('/stock-in', [StockInController::class, 'index']);
        Route::post('/stock-in', [StockInController::class, 'store']);
        Route::get('/stock-in/{stock_in}', [StockInController::class, 'show']);
        Route::put('/stock-in/{stock_in}', [StockInController::class, 'update']);
        Route::delete('/stock-in/{stock_in}', [StockInController::class, 'destroy']);

        // Report khusus admin
        Route::get('/reports/low-stock', [ReportController::class, 'lowStock']);
        Route::get('/reports/stock-in', [ReportController::class, 'stockInReport']);
        Route::get('/reports/sales', [ReportController::class, 'salesReport']);
    });
});