<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

// Model untuk merepresentasikan tabel categories di database
class Category extends Model
{
    use HasFactory; // Mendukung pembuatan data dummy untuk testing

    protected $fillable = [
        'code',
        'name',
    ];

    public function items()
    {
        return $this->hasMany(Item::class);
    }
}