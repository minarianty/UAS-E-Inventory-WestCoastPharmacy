<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Distributor;

class DistributorSeeder extends Seeder
{
    public function run(): void
    {
        Distributor::updateOrCreate(
            ['name' => 'PT Sehat Selalu'],
            [
                'email' => 'kontak@sehatselalu.com',
                'phone' => '08123456789',
                'address' => 'Bandung',
            ]
        );

        Distributor::updateOrCreate(
            ['name' => 'PT Farma Jaya'],
            [
                'email' => 'sales@farmajaya.id',
                'phone' => '082345678901',
                'address' => 'Jakarta',
            ]
        );

        Distributor::updateOrCreate(
            ['name' => 'CV Medika Abadi'],
            [
                'email' => 'info@medikaabadi.com',
                'phone' => '083456789012',
                'address' => 'Surabaya',
            ]
        );
    }
}