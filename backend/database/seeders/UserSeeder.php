<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@apotek.com'],
            [
                'name' => 'Admin Pharmacy',
                'password' => Hash::make('password123'),
                'role' => 'admin',
            ]
        );

        User::updateOrCreate(
            ['email' => 'kasir@apotek.com'],
            [
                'name' => 'Cashier Pharmacy',
                'password' => Hash::make('password123'),
                'role' => 'kasir',
            ]
        );
    }
}