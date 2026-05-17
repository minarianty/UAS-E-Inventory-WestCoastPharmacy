<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\Sale;
use App\Models\Item;

// Model untuk merepresentasikan tabel detail penjualan di database
class SaleDetail extends Model
{
    // Daftar kolom yang diizinkan untuk diisi secara massal
    protected $fillable = [
        'sale_id',
        'item_id',
        'qty',
        'price',
        'subtotal'
    ];

    // Relasi Many-to-One: Setiap detail ini adalah bagian dari satu transaksi penjualan utama
    public function sale()
    {
        return $this->belongsTo(Sale::class);
    }

    // Relasi Many-to-One: Menghubungkan detail penjualan dengan data barang (item) yang dijual
    public function item()
    {
        return $this->belongsTo(Item::class);
    }
}