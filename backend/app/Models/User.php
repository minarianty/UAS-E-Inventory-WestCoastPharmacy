<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use App\Models\StockIn;
use App\Models\Sale;

// Model utama untuk data pengguna aplikasi (admin, kasir, atau pelanggan)
class User extends Authenticatable
{
    // Menggunakan fitur Token API (Sanctum), Data Dummy (Factory), dan Notifikasi
    use HasApiTokens, HasFactory, Notifiable;

    // Daftar kolom yang diizinkan untuk diisi secara massal
    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
    ];

    // Daftar kolom yang disembunyikan dari response (seperti saat ditarik via API)
    protected $hidden = [
        'password',
        'remember_token',
    ];

    // Pengaturan format tipe data otomatis (contoh: password otomatis terbaca sebagai hash)
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    // Relasi One-to-Many: Riwayat barang masuk yang dicatat oleh user (admin/staff) ini
    public function stockIns()
    {
        return $this->hasMany(StockIn::class, 'created_by');
    }

    // Relasi One-to-Many: Riwayat transaksi pembelian user ini (jika perannya sebagai pelanggan)
    public function salesAsCustomer()
    {
        return $this->hasMany(Sale::class, 'customer_id');
    }

    // Relasi One-to-Many: Riwayat transaksi penjualan yang diproses oleh user ini (sebagai admin/kasir)
    public function salesAsCreator()
    {
        return $this->hasMany(Sale::class, 'created_by');
    }
}