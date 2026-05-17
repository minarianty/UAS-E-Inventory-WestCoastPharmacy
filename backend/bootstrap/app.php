<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

// Menginisialisasi dan mengatur konfigurasi utama aplikasi Laravel
return Application::configure(basePath: dirname(__DIR__))
    // Mendaftarkan file rute (routing) yang akan digunakan aplikasi
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    // Mendaftarkan dan mengatur middleware aplikasi
    ->withMiddleware(function ($middleware) {
        // Membuat alias 'role' agar middleware lebih mudah dipanggil di dalam file route
        $middleware->alias([
            'role' => \App\Http\Middleware\RoleMiddleware::class,
        ]);
    })  
    // Mengatur penanganan error atau pengecualian (exceptions)
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();