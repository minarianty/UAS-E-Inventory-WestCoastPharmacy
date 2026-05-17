<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Artisan;

Route::get('/', function () {
    return view('welcome');
});
Route::get('/clear-cache-marisa-123', function () {
    Artisan::call('optimize:clear');
    Artisan::call('config:clear');
    Artisan::call('route:clear');
    Artisan::call('cache:clear');
    Artisan::call('view:clear');

    return response()->json([
        'success' => true,
        'message' => 'Cache Laravel berhasil dibersihkan.',
        'commands' => [
            'optimize:clear',
            'config:clear',
            'route:clear',
            'cache:clear',
            'view:clear',
        ],
    ]);
});
