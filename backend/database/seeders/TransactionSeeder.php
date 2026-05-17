<?php

namespace Database\Seeders;

use App\Models\Item;
use App\Models\Distributor;
use App\Models\User;
use App\Models\StockIn;
use App\Models\StockInDetail;
use App\Models\Sale;
use App\Models\SaleDetail;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class TransactionSeeder extends Seeder
{
    public function run(): void
    {
        $items = Item::all();
        $distributors = Distributor::all();
        $admin = User::where('role', 'admin')->first();
        $kasir = User::where('role', 'kasir')->first();

        if ($items->isEmpty() || $distributors->isEmpty() || !$admin) {
            return;
        }

        // --- SEED STOCK IN (Barang Masuk) ---
        foreach ($distributors as $distributor) {
            $stockIn = StockIn::create([
                'date' => now()->subDays(rand(1, 10)),
                'distributor_id' => $distributor->id,
                'created_by' => $admin->id,
                'note' => 'Stok awal dari seeder',
            ]);

            // Ambil 10 item acak untuk setiap distributor
            foreach ($items->random(10) as $item) {
                $qty = rand(50, 100);
                StockInDetail::create([
                    'stock_in_id' => $stockIn->id,
                    'item_id' => $item->id,
                    'qty' => $qty,
                    'buy_price' => $item->price * 0.8,
                ]);

                $item->increment('stock', $qty);
            }
        }

        // --- SEED SALES (Barang Keluar) ---
        for ($i = 0; $i < 20; $i++) {
            $sale = Sale::create([
                'invoice_number' => 'INV-' . now()->subDays(rand(0, 5))->format('YmdHis') . rand(100, 999),
                'date' => now()->subDays(rand(0, 5)),
                'created_by' => $kasir->id ?? $admin->id,
                'total' => 0,
                'status' => 'completed',
                'note' => 'Transaksi dummy',
            ]);

            $total = 0;
            // Ambil 1-5 item acak untuk setiap transaksi
            foreach ($items->where('stock', '>', 10)->random(rand(1, 5)) as $item) {
                $qty = rand(1, 5);
                $subtotal = $qty * $item->price;

                SaleDetail::create([
                    'sale_id' => $sale->id,
                    'item_id' => $item->id,
                    'qty' => $qty,
                    'price' => $item->price,
                    'subtotal' => $subtotal,
                ]);

                $item->decrement('stock', $qty);
                $total += $subtotal;
            }

            $sale->update(['total' => $total]);
        }
    }
}
