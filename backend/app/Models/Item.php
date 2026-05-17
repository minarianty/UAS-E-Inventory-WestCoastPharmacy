<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\Category;
use App\Models\StockInDetail;
use App\Models\SaleDetail;

// Model untuk merepresentasikan tabel items di database
class Item extends Model
{
    // Daftar kolom yang diizinkan untuk diisi secara massal
    protected $fillable = [
        'code',
        'name',
        'category_id',
        'unit',
        'stock',
        'min_stock',
        'price',
        'description'
    ];

    // Relasi Many-to-One: Setiap item tergabung dalam satu kategori
    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    // Relasi One-to-Many: Satu item bisa memiliki banyak riwayat detail barang masuk
    public function stockInDetails()
    {
        return $this->hasMany(StockInDetail::class);
    }

    // Relasi One-to-Many: Satu item bisa memiliki banyak riwayat detail barang keluar
    public function saleDetails()
    {
        return $this->hasMany(SaleDetail::class);
    }
}