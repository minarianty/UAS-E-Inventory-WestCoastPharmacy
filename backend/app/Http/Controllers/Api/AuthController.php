<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    // Menangani pendaftaran user baru
    public function register(Request $request)
    {
        // Validasi input data
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email',
            'password' => 'required|string|min:6|confirmed',
        ]);

        // Simpan data user ke database (Password wajib di-hash)
        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']), // Perbaikan: Tambahkan enkripsi password
            'role' => 'customer',
        ]);

        // Buat token akses API
        $token = $user->createToken('auth_token')->plainTextToken;

        // Kembalikan response sukses
        return response()->json([
            'message' => 'Register berhasil',
            'user' => $user,
            'token' => $token,
        ], 201);
    }

    // Menangani proses masuk aplikasi
    public function login(Request $request)
    {
        // Validasi input kredensial
        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        // Upaya login menggunakan Auth::attempt
        if (!\Illuminate\Support\Facades\Auth::attempt($credentials)) {
            return response()->json([
                'message' => 'Email atau password salah'
            ], 401);
        }

        // Ambil data user yang berhasil login
        $user = \Illuminate\Support\Facades\Auth::user();

        // Batasi akses login hanya untuk admin dan kasir
        if (!in_array($user->role, ['admin', 'kasir'])) {
            return response()->json([
                'message' => 'Role ini tidak diizinkan login'
            ], 403);
        }

        // Generate token akses jika berhasil
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Login berhasil',
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => $user,
        ]);
    }

    // Menangani proses keluar aplikasi
    public function logout(Request $request)
    {
        // Hapus token yang sedang digunakan
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logout berhasil',
        ]);
    }

    // Mengambil profil data user yang sedang login
    public function me(Request $request)
    {
        return response()->json([
            'user' => $request->user(),
        ]);
    }
}