<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\StockIn;

// Model untuk merepresentasikan tabel distributors di database
class Distributor extends Model
{
    // Daftar kolom yang diizinkan untuk diisi secara massal
    protected $fillable = [
        'name',
        'email',
        'phone',
        'address'
    ];

    // Relasi One-to-Many: Satu distributor bisa memiliki banyak riwayat barang masuk
    public function stockIns()
    {
        return $this->hasMany(StockIn::class);
    }
}