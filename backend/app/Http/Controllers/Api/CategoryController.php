<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    // Menampilkan semua data kategori dari yang terbaru
    public function index()
    {
        $categories = Category::withCount('items')->latest()->get();

        return response()->json([
            'message' => 'Data kategori berhasil diambil',
            'data' => $categories
        ]);
    }

    // Menyimpan data kategori baru
    public function store(Request $request)
    {
        // Format input: code jadi huruf besar, hapus spasi berlebih
        $request->merge([
            'code' => $request->filled('code')
                ? strtoupper(trim($request->code))
                : null,
            'name' => $request->filled('name')
                ? trim($request->name)
                : $request->name,
        ]);

        // Validasi input data
        $validated = $request->validate([
            'code' => [
                'nullable',
                'string',
                'max:50',
                Rule::unique('categories', 'code'),
            ],
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('categories', 'name'),
            ],
        ]);

        // Simpan data ke database
        $category = Category::create($validated);

        return response()->json([
            'message' => 'Kategori berhasil ditambahkan',
            'data' => $category
        ], 201);
    }

    // Menampilkan detail satu kategori berdasarkan ID
    public function show(string $id)
    {
        $category = Category::findOrFail($id);

        return response()->json([
            'message' => 'Detail kategori berhasil diambil',
            'data' => $category
        ]);
    }

    // Mengupdate data kategori yang sudah ada
    public function update(Request $request, string $id)
    {
        // Pastikan kategori yang akan diedit tersedia
        $category = Category::findOrFail($id);

        // Format input
        $request->merge([
            'code' => $request->filled('code')
                ? strtoupper(trim($request->code))
                : null,
            'name' => $request->filled('name')
                ? trim($request->name)
                : $request->name,
        ]);

        // Validasi input, kecualikan ID ini dari aturan unique
        $validated = $request->validate([
            'code' => [
                'nullable',
                'string',
                'max:50',
                Rule::unique('categories', 'code')->ignore($category->id),
            ],
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('categories', 'name')->ignore($category->id),
            ],
        ]);

        // Simpan perubahan ke database
        $category->update($validated);

        return response()->json([
            'message' => 'Kategori berhasil diupdate',
            'data' => $category
        ]);
    }

    // Menghapus data kategori
    public function destroy(string $id)
    {
        $category = Category::findOrFail($id);
        $category->delete();

        return response()->json([
            'message' => 'Kategori berhasil dihapus'
        ]);
    }
}