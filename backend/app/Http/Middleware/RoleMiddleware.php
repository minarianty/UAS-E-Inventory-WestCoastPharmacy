<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RoleMiddleware
{
    public function handle(Request $request, Closure $next, ...$roles): Response
    {
        // Cek apakah user sudah login
        if (! $request->user()) {
            return response()->json([
                'message' => 'Unauthenticated'
            ], 401);
        }

        $allowedRoles = [];

        // Kumpulkan role yang diizinkan (mendukung parameter array atau dipisah koma)
        foreach ($roles as $role) {
            $allowedRoles = array_merge($allowedRoles, explode(',', $role));
        }

        // Bersihkan spasi ekstra pada nama role
        $allowedRoles = array_map('trim', $allowedRoles);

        // Blokir akses jika role user tidak ada di daftar yang diizinkan
        if (! in_array($request->user()->role, $allowedRoles)) {
            return response()->json([
                'message' => 'Akses ditolak'
            ], 403);
        }

        // Lanjutkan request jika role sesuai
        return $next($request);
    }
}