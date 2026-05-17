<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Item;
use App\Models\Sale;
use App\Models\SaleDetail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SaleController extends Controller
{
    // Menampilkan semua data transaksi barang keluar (penjualan)
    public function index()
    {
        $sales = Sale::with(['creator', 'details.item'])
            ->latest()
            ->get();

        return response()->json([
            'message' => 'Data barang keluar berhasil diambil',
            'data' => $sales
        ]);
    }

    // Menyimpan transaksi barang keluar baru beserta detailnya
    public function store(Request $request)
    {
        $validated = $this->validateSale($request);

        try {
            // Gunakan transaksi DB agar jika gagal, semua proses dibatalkan otomatis
            $sale = DB::transaction(function () use ($validated, $request) {
                $total = 0;

                // Buat data utama (header) transaksi
                $sale = Sale::create([
                    'invoice_number' => 'INV-' . now()->format('YmdHis'),
                    'date' => $validated['date'],
                    'customer_id' => null,
                    'created_by' => $request->user()->id,
                    'total' => 0,
                    'status' => $validated['status'],
                    'note' => $validated['note'] ?? null,
                ]);

                // Proses setiap item dalam keranjang
                foreach ($validated['details'] as $detail) {
                    // Kunci baris item ini saat dicek agar aman dari bentrok (race condition)
                    $item = Item::lockForUpdate()->findOrFail($detail['item_id']);

                    if ((int) $detail['qty'] > (int) $item->stock) {
                        throw new \Exception('Stok item ' . $item->name . ' tidak mencukupi');
                    }

                    $qty = (int) $detail['qty'];
                    $price = (float) $detail['price'];
                    $subtotal = $qty * $price;

                    // Simpan detail item yang keluar
                    SaleDetail::create([
                        'sale_id' => $sale->id,
                        'item_id' => $item->id,
                        'qty' => $qty,
                        'price' => $price,
                        'subtotal' => $subtotal,
                    ]);

                    // Kurangi stok barang
                    $item->decrement('stock', $qty);

                    $total += $subtotal;
                }

                // Update total harga di transaksi utama
                $sale->update([
                    'total' => $total
                ]);

                return $sale->load(['creator', 'details.item']);
            });

            return response()->json([
                'message' => 'Barang keluar berhasil ditambahkan',
                'data' => $sale
            ], 201);
        } catch (\Throwable $error) {
            return response()->json([
                'message' => $error->getMessage() ?: 'Gagal menambahkan barang keluar'
            ], 422);
        }
    }

    // Menampilkan detail spesifik satu transaksi berdasarkan ID
    public function show(string $id)
    {
        $sale = Sale::with(['creator', 'details.item'])->findOrFail($id);

        return response()->json([
            'message' => 'Detail barang keluar berhasil diambil',
            'data' => $sale
        ]);
    }

    // Mengupdate data transaksi yang sudah ada
    public function update(Request $request, string $id)
    {
        $validated = $this->validateSale($request);

        try {
            $sale = DB::transaction(function () use ($validated, $id) {
                $sale = Sale::with(['details'])->findOrFail($id);

                // Kembalikan stok lama ke item sebelum detailnya dihapus/diubah
                foreach ($sale->details as $oldDetail) {
                    $oldItem = Item::lockForUpdate()->find($oldDetail->item_id);

                    if ($oldItem) {
                        $oldItem->increment('stock', (int) $oldDetail->qty);
                    }
                }

                // Hapus semua detail lama
                $sale->details()->delete();

                $total = 0;

                // Simpan detail baru dan kurangi stok item berdasarkan input terbaru
                foreach ($validated['details'] as $detail) {
                    $item = Item::lockForUpdate()->findOrFail($detail['item_id']);

                    $qty = (int) $detail['qty'];
                    $price = (float) $detail['price'];

                    // Cek lagi apakah stok cukup (setelah stok lama dikembalikan)
                    if ($qty > (int) $item->stock) {
                        throw new \Exception('Stok item ' . $item->name . ' tidak mencukupi');
                    }

                    $subtotal = $qty * $price;

                    SaleDetail::create([
                        'sale_id' => $sale->id,
                        'item_id' => $item->id,
                        'qty' => $qty,
                        'price' => $price,
                        'subtotal' => $subtotal,
                    ]);

                    $item->decrement('stock', $qty);

                    $total += $subtotal;
                }

                // Update data transaksi utama
                $sale->update([
                    'date' => $validated['date'],
                    'status' => $validated['status'],
                    'note' => $validated['note'] ?? null,
                    'total' => $total,
                ]);

                return $sale->load(['creator', 'details.item']);
            });

            return response()->json([
                'message' => 'Barang keluar berhasil diupdate',
                'data' => $sale
            ]);
        } catch (\Throwable $error) {
            return response()->json([
                'message' => $error->getMessage() ?: 'Gagal mengupdate barang keluar'
            ], 422);
        }
    }

    // Menghapus data transaksi dan mengembalikan stok barang
    public function destroy(string $id)
    {
        try {
            DB::transaction(function () use ($id) {
                $sale = Sale::with(['details'])->findOrFail($id);

                // Kembalikan stok item dari semua detail yang akan dihapus
                foreach ($sale->details as $detail) {
                    $item = Item::lockForUpdate()->find($detail->item_id);

                    if ($item) {
                        $item->increment('stock', (int) $detail->qty);
                    }
                }

                // Hapus detail lalu hapus transaksi utamanya
                $sale->details()->delete();
                $sale->delete();
            });

            return response()->json([
                'message' => 'Barang keluar berhasil dihapus'
            ]);
        } catch (\Throwable $error) {
            return response()->json([
                'message' => $error->getMessage() ?: 'Gagal menghapus barang keluar'
            ], 422);
        }
    }

    // Fungsi internal untuk memvalidasi request data transaksi
    private function validateSale(Request $request)
    {
        return $request->validate([
            'date' => 'required|date',
            'status' => 'required|string|max:50',
            'note' => 'nullable|string',
            'details' => 'required|array|min:1',
            'details.*.item_id' => 'required|exists:items,id',
            'details.*.qty' => 'required|integer|min:1',
            'details.*.price' => 'required|numeric|min:0',
        ], [
            // Pesan error custom dalam bahasa Indonesia
            'date.required' => 'Tanggal wajib diisi.',
            'status.required' => 'Status wajib diisi.',
            'details.required' => 'Detail sales wajib diisi.',
            'details.array' => 'Format detail sales tidak valid.',
            'details.min' => 'Minimal harus ada 1 detail sales.',
            'details.*.item_id.required' => 'Item wajib dipilih.',
            'details.*.item_id.exists' => 'Item tidak ditemukan.',
            'details.*.qty.required' => 'Qty wajib diisi.',
            'details.*.qty.integer' => 'Qty harus berupa angka.',
            'details.*.qty.min' => 'Qty minimal 1.',
            'details.*.price.required' => 'Harga wajib diisi.',
            'details.*.price.numeric' => 'Harga harus berupa angka.',
            'details.*.price.min' => 'Harga tidak boleh kurang dari 0.',
        ]);
    }
}