<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['name' => 'Obat Tablet', 'code' => '001'],
            ['name' => 'Obat Sirup', 'code' => 'SRP'],
            ['name' => 'Obat Kapsul', 'code' => 'KPS'],
            ['name' => 'Vitamin', 'code' => 'VIT'],
            ['name' => 'Alat Kesehatan', 'code' => 'ALK'],
        ];

        foreach ($categories as $category) {
            Category::updateOrCreate(
                ['name' => $category['name']],
                $category
            );
        }
    }
}