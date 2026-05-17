<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\StockIn;
use App\Models\StockInDetail;
use App\Models\Item;
use Illuminate\Support\Facades\DB;

class StockInController extends Controller
{
    public function index()
    {
        // ambil semua data stock in + relasi
        $data = StockIn::with(['details.item', 'distributor', 'creator'])
            ->latest()
            ->get();

        return response()->json([
            'data' => $data
        ]);
    }

    public function store(Request $request)
    {
        // validasi input
        $request->validate([
            'date' => 'required|date',
            'distributor_id' => 'required|exists:distributors,id',
            'details' => 'required|array|min:1',
            'details.*.item_id' => 'required|exists:items,id',
            'details.*.qty' => 'required|integer|min:1',
            'details.*.buy_price' => 'required|numeric|min:0',
        ]);

        DB::beginTransaction();

        try {
            // simpan data utama
            $stockIn = StockIn::create([
                'date' => $request->date,
                'distributor_id' => $request->distributor_id,
                'note' => $request->note,
                'created_by' => auth()->id(),
            ]);

            // simpan detail + tambah stok
            foreach ($request->details as $detail) {
                StockInDetail::create([
                    'stock_in_id' => $stockIn->id,
                    'item_id' => $detail['item_id'],
                    'qty' => $detail['qty'],
                    'buy_price' => $detail['buy_price'],
                    'expired_date' => $detail['expired_date'] ?? null,
                    'batch_number' => $detail['batch_number'] ?? null,
                ]);

                $item = Item::find($detail['item_id']);
                if ($item) {
                    $item->stock += $detail['qty'];
                    $item->save();
                }
            }

            DB::commit();

            return response()->json([
                'message' => 'Stock In berhasil disimpan',
                'data' => $stockIn->load('details.item'),
            ]);

        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'message' => 'Gagal menyimpan stock in',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function show($id)
    {
        // ambil 1 data berdasarkan id
        $data = StockIn::with(['details.item', 'distributor', 'creator'])
            ->findOrFail($id);

        return response()->json([
            'data' => $data
        ]);
    }

    public function update(Request $request, $id)
    {
        // validasi input
        $request->validate([
            'date' => 'required|date',
            'distributor_id' => 'required|exists:distributors,id',
            'details' => 'required|array|min:1',
            'details.*.item_id' => 'required|exists:items,id',
            'details.*.qty' => 'required|integer|min:1',
            'details.*.buy_price' => 'required|numeric|min:0',
        ]);

        DB::beginTransaction();

        try {
            $stockIn = StockIn::with('details')->findOrFail($id);

            // kurangi stok lama (rollback)
            foreach ($stockIn->details as $old) {
                $item = Item::find($old->item_id);
                if ($item) {
                    $item->stock -= $old->qty;
                    $item->save();
                }
            }

            // hapus detail lama
            $stockIn->details()->delete();

            // update data utama
            $stockIn->update([
                'date' => $request->date,
                'distributor_id' => $request->distributor_id,
                'note' => $request->note,
            ]);

            // simpan detail baru + tambah stok lagi
            foreach ($request->details as $detail) {
                StockInDetail::create([
                    'stock_in_id' => $stockIn->id,
                    'item_id' => $detail['item_id'],
                    'qty' => $detail['qty'],
                    'buy_price' => $detail['buy_price'],
                    'expired_date' => $detail['expired_date'] ?? null,
                    'batch_number' => $detail['batch_number'] ?? null,
                ]);

                $item = Item::find($detail['item_id']);
                if ($item) {
                    $item->stock += $detail['qty'];
                    $item->save();
                }
            }

            DB::commit();

            return response()->json([
                'message' => 'Stock In berhasil diupdate',
                'data' => $stockIn->load('details.item'),
            ]);

        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'message' => 'Gagal update stock in',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            $stockIn = StockIn::with('details')->findOrFail($id);

            // kurangi stok sebelum hapus
            foreach ($stockIn->details as $detail) {
                $item = Item::find($detail->item_id);
                if ($item) {
                    $item->stock -= $detail->qty;
                    $item->save();
                }
            }

            // hapus data
            $stockIn->details()->delete();
            $stockIn->delete();

            DB::commit();

            return response()->json([
                'message' => 'Stock In berhasil dihapus',
            ]);

        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'message' => 'Gagal hapus stock in',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}