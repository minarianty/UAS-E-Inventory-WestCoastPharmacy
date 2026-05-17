<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Item;
use Illuminate\Database\Seeder;

class ItemSeeder extends Seeder
{
    public function run(): void
    {
        $categories = Category::all();
        $units = ['strip', 'botol', 'box', 'pcs', 'tablet'];
        $names = ['Paracetamol', 'Amoxicillin', 'OBH Sirup', 'Vitamin C', 'Neurobion', 'Sanmol', 'Betadine', 'Promag', 'Diapet', 'Antimo'];

        for ($i = 1; $i <= 10; $i++) {
            $category = $categories->random();
            $name = $names[array_rand($names)] . ' ' . $i;
            
            Item::create([
                'code' => 'OBT' . str_pad($i, 3, '0', STR_PAD_LEFT),
                'name' => $name,
                'category_id' => $category->id,
                'unit' => $units[array_rand($units)],
                'stock' => 0, // Akan diisi oleh TransactionSeeder
                'min_stock' => rand(5, 10),
                'price' => rand(5, 100) * 1000,
                'description' => 'Deskripsi untuk ' . $name,
            ]);
        }
    }
}