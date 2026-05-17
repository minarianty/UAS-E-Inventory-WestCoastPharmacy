<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Item;
use App\Models\Sale;
use App\Models\StockIn;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    // Mengambil ringkasan data jumlah inventori dan transaksi
    public function summary()
    {
        $totalItems = Item::count();
        $totalStockIn = StockIn::count();
        $totalSales = Sale::count();
        $lowStockItems = Item::whereColumn('stock', '<=', 'min_stock')->get();

        return response()->json([
            'message' => 'Ringkasan laporan berhasil diambil',
            'data' => [
                'total_items' => $totalItems,
                'total_stock_in_transactions' => $totalStockIn,
                'total_sales_transactions' => $totalSales,
                'low_stock_items' => $lowStockItems,
            ]
        ]);
    }

    // Menampilkan daftar barang yang stoknya sudah mencapai batas minimum
    public function lowStock()
    {
        $items = \App\Models\Item::with('category')
            ->whereColumn('stock', '<=', 'min_stock')
            ->orderBy('stock')
            ->get();

        return response()->json([
            'message' => 'Data stok menipis berhasil diambil',
            'data' => $items
        ]);
    }

    // Mengambil laporan riwayat seluruh transaksi barang masuk beserta detailnya
    public function stockInReport()
    {
        $stockIns = \App\Models\StockIn::with(['distributor', 'creator', 'details.item'])
            ->latest()
            ->get();

        return response()->json([
            'message' => 'Laporan barang masuk berhasil diambil',
            'data' => $stockIns
        ]);
    }

    // Mengambil laporan riwayat seluruh transaksi barang keluar (penjualan)
    public function salesReport()
    {
        $sales = \App\Models\Sale::with(['creator', 'details.item'])
            ->latest()
            ->get();

        return response()->json([
            'message' => 'Laporan barang keluar berhasil diambil',
            'data' => $sales
        ]);
    }

    // Menyajikan semua metrik dan statistik utama untuk tampilan awal dashboard
    public function dashboard()
    {
        $totalCategories = \App\Models\Category::count();
        $totalDistributors = \App\Models\Distributor::count();
        $totalItems = \App\Models\Item::count();
        $totalStock = \App\Models\Item::sum('stock');
        $totalStockIn = \App\Models\StockIn::count();
        $totalSales = \App\Models\Sale::count();

        // Mengambil 5 barang teratas dengan stok paling menipis
        $lowStockItems = \App\Models\Item::with('category')
            ->whereColumn('stock', '<=', 'min_stock')
            ->orderBy('stock')
            ->take(5)
            ->get();

        return response()->json([
            'message' => 'Data dashboard berhasil diambil',
            'data' => [
                'total_categories' => $totalCategories,
                'total_distributors' => $totalDistributors,
                'total_items' => $totalItems,
                'total_stock' => $totalStock,
                'total_stock_in_transactions' => $totalStockIn,
                'total_sales_transactions' => $totalSales,
                'low_stock_items' => $lowStockItems,
            ]
        ]);
    }
}