<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\StockIn;
use App\Models\Item;

// Model untuk merepresentasikan tabel detail barang masuk di database
class StockInDetail extends Model
{
    // Daftar kolom yang diizinkan untuk diisi secara massal
    protected $fillable = [
        'stock_in_id',
        'item_id',
        'qty',
        'buy_price',
        'expired_date',
        'batch_number'
    ];

    // Relasi Many-to-One: Setiap detail ini adalah bagian dari satu transaksi barang masuk utama
    public function stockIn()
    {
        return $this->belongsTo(StockIn::class);
    }

    // Relasi Many-to-One: Menghubungkan detail transaksi dengan data barang (item) terkait
    public function item()
    {
        return $this->belongsTo(Item::class);
    }
}