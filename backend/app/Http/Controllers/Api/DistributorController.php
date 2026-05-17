<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Distributor;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DistributorController extends Controller
{
    // Menampilkan semua data distributor dari yang terbaru
    public function index()
    {
        $distributors = Distributor::latest()->get();

        return response()->json([
            'message' => 'Data distributor berhasil diambil',
            'data' => $distributors
        ]);
    }

    // Memvalidasi dan menyimpan data distributor baru
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:distributors,name',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string'
        ]);

        $distributor = Distributor::create($validated);

        return response()->json([
            'message' => 'Distributor berhasil ditambahkan',
            'data' => $distributor
        ], 201);
    }

    // Menampilkan detail spesifik satu distributor berdasarkan ID
    public function show(string $id)
    {
        $distributor = Distributor::findOrFail($id);

        return response()->json([
            'message' => 'Detail distributor berhasil diambil',
            'data' => $distributor
        ]);
    }

    // Memvalidasi dan mengupdate data distributor yang sudah ada
    public function update(Request $request, string $id)
    {
        $distributor = Distributor::findOrFail($id);

        // Validasi input, kecualikan ID ini dari aturan unique pada nama
        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('distributors', 'name')->ignore($distributor->id),
            ],
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string'
        ]);

        $distributor->update($validated);

        return response()->json([
            'message' => 'Distributor berhasil diupdate',
            'data' => $distributor
        ]);
    }

    // Menghapus data distributor dari database
    public function destroy(string $id)
    {
        $distributor = Distributor::findOrFail($id);
        $distributor->delete();

        return response()->json([
            'message' => 'Distributor berhasil dihapus'
        ]);
    }
}