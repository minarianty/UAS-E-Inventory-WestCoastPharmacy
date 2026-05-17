<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\Distributor;
use App\Models\User;
use App\Models\StockInDetail;

// Model untuk merepresentasikan tabel transaksi barang masuk di database
class StockIn extends Model
{
    // Daftar kolom yang diizinkan untuk diisi secara massal
    protected $fillable = [
        'date',
        'distributor_id',
        'created_by',
        'note'
    ];

    // Relasi Many-to-One: Menghubungkan transaksi barang masuk dengan data distributor
    public function distributor()
    {
        return $this->belongsTo(Distributor::class);
    }

    // Relasi Many-to-One: Menghubungkan transaksi dengan user (admin/staff) yang mencatatnya
    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    // Relasi One-to-Many: Satu transaksi barang masuk bisa mencakup banyak detail item barang
    public function details()
    {
        return $this->hasMany(StockInDetail::class);
    }
}