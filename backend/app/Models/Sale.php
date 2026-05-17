<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\User;
use App\Models\SaleDetail;

// Model untuk merepresentasikan tabel sales (penjualan) di database
class Sale extends Model
{
    // Daftar kolom yang diizinkan untuk diisi secara massal
    protected $fillable = [
        'invoice_number',
        'date',
        'customer_id',
        'created_by',
        'total',
        'status',
        'note'
    ];

    // Relasi Many-to-One: Menghubungkan transaksi dengan data pelanggan
    public function customer()
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    // Relasi Many-to-One: Menghubungkan transaksi dengan user (admin/kasir) yang membuatnya
    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    // Relasi One-to-Many: Satu transaksi penjualan bisa memiliki banyak detail item
    public function details()
    {
        return $this->hasMany(SaleDetail::class);
    }
}