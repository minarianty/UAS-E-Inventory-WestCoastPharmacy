<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Item;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ItemController extends Controller
{
    // Menampilkan semua data item beserta detail kategorinya
    public function index()
    {
        $items = Item::with('category')->latest()->get();

        return response()->json([
            'message' => 'Data item berhasil diambil',
            'data' => $items
        ]);
    }

    // Memvalidasi dan menyimpan data item baru
    public function store(Request $request)
    {
        $validated = $request->validate([
            'code' => 'required|string|max:100|unique:items,code',
            'name' => 'required|string|max:255',
            'category_id' => 'required|exists:categories,id',
            'unit' => 'required|string|max:50',
            'stock' => 'required|integer|min:0',
            'min_stock' => 'required|integer|min:0',
            'price' => 'required|numeric|min:0',
            'description' => 'nullable|string',
        ]);

        $item = Item::create($validated);
        $item->load('category'); // Memuat relasi kategori untuk response

        return response()->json([
            'message' => 'Item berhasil ditambahkan',
            'data' => $item
        ], 201);
    }

    // Menampilkan detail spesifik satu item berdasarkan ID
    public function show(string $id)
    {
        $item = Item::with('category')->findOrFail($id);

        return response()->json([
            'message' => 'Detail item berhasil diambil',
            'data' => $item
        ]);
    }

    // Memvalidasi dan mengupdate data item yang sudah ada
    public function update(Request $request, string $id)
    {
        $item = Item::findOrFail($id);

        // Validasi input, kecualikan ID ini dari aturan unique pada code
        $validated = $request->validate([
            'code' => [
                'required',
                'string',
                'max:100',
                Rule::unique('items', 'code')->ignore($item->id),
            ],
            'name' => 'required|string|max:255',
            'category_id' => 'required|exists:categories,id',
            'unit' => 'required|string|max:50',
            'stock' => 'required|integer|min:0',
            'min_stock' => 'required|integer|min:0',
            'price' => 'required|numeric|min:0',
            'description' => 'nullable|string',
        ]);

        $item->update($validated);
        $item->load('category'); // Memuat relasi kategori terbaru untuk response

        return response()->json([
            'message' => 'Item berhasil diupdate',
            'data' => $item
        ]);
    }

    // Menghapus data item dari database
    public function destroy(string $id)
    {
        $item = Item::findOrFail($id);
        $item->delete();

        return response()->json([
            'message' => 'Item berhasil dihapus'
        ]);
    }
}