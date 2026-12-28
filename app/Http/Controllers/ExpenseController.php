<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Expense;
use App\Support\Rupiah;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class ExpenseController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $expense = $request->user()->expenses()->create($this->validated($request));

        return redirect()
            ->route('home', ['tanggal' => $expense->spent_on->toDateString()])
            ->with('status', 'Pengeluaran disimpan.');
    }

    public function edit(Request $request, Expense $expense): View
    {
        abort_unless($expense->user_id === $request->user()->id, 403);

        return view('expenses.edit', [
            'expense' => $expense,
            'categories' => Category::query()->orderBy('sort')->get(),
        ]);
    }

    public function update(Request $request, Expense $expense): RedirectResponse
    {
        abort_unless($expense->user_id === $request->user()->id, 403);

        $expense->update($this->validated($request));

        return redirect()
            ->route('home', ['tanggal' => $expense->spent_on->toDateString()])
            ->with('status', 'Perubahan disimpan.');
    }

    public function destroy(Request $request, Expense $expense): RedirectResponse
    {
        abort_unless($expense->user_id === $request->user()->id, 403);

        $date = $expense->spent_on->toDateString();
        $expense->delete();

        return redirect()->route('home', ['tanggal' => $date])->with('status', 'Pengeluaran dihapus.');
    }

    private function validated(Request $request): array
    {
        $request->merge(['amount' => Rupiah::parse($request->input('amount'))]);

        return $request->validate([
            'amount' => ['required', 'integer', 'min:1', 'max:9999999999'],
            'name' => ['required', 'string', 'max:100'],
            'category_id' => ['required', 'exists:categories,id'],
            'spent_on' => ['required', 'date_format:Y-m-d', 'before_or_equal:today'],
        ], [
            'amount.required' => 'Isi jumlah pengeluaran.',
            'amount.integer' => 'Jumlah harus berupa angka.',
            'amount.min' => 'Jumlah harus lebih dari Rp 0.',
            'amount.max' => 'Jumlah terlalu besar.',
            'name.required' => 'Isi nama produk.',
            'name.max' => 'Nama produk maksimal 100 karakter.',
            'category_id.required' => 'Pilih satu kategori.',
            'category_id.exists' => 'Kategori tidak dikenal.',
            'spent_on.required' => 'Isi tanggal.',
            'spent_on.date_format' => 'Tanggal tidak valid.',
            'spent_on.before_or_equal' => 'Tanggal tidak boleh di masa depan.',
        ]);
    }
}
