<?php

namespace App\Http\Controllers;

use App\Models\Budget;
use App\Support\Rupiah;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class BudgetController extends Controller
{
    public function save(Request $request): RedirectResponse
    {
        $request->merge(['amount' => Rupiah::parse($request->input('amount'))]);

        $data = $request->validateWithBag('budget', [
            'amount' => ['required', 'integer', 'min:1', 'max:9999999999'],
            'period' => ['required', Rule::in(array_keys(Budget::PERIODS))],
        ], [
            'amount.required' => 'Isi jumlah anggaran.',
            'amount.integer' => 'Jumlah harus berupa angka.',
            'amount.min' => 'Anggaran harus lebih dari Rp 0.',
            'amount.max' => 'Jumlah terlalu besar.',
            'period.required' => 'Pilih periode anggaran.',
            'period.in' => 'Periode tidak dikenal.',
        ]);

        $user = $request->user();
        $budget = $user->budget()->first();
        $budget ? $budget->update($data) : $user->budget()->create($data);

        return redirect()->route('home', $this->dateQuery($request))->with('status', 'Anggaran disimpan.');
    }

    public function override(Request $request): RedirectResponse
    {
        $request->merge(['override_amount' => Rupiah::parse($request->input('override_amount'))]);

        $data = $request->validateWithBag('budget', [
            'override_amount' => ['required', 'integer', 'min:0', 'max:9999999999'],
            'tanggal' => ['required', 'date_format:Y-m-d'],
        ], [
            'override_amount.required' => 'Isi batas untuk hari ini.',
            'override_amount.integer' => 'Batas harus berupa angka.',
        ]);

        $request->user()->budget?->update([
            'override_amount' => $data['override_amount'],
            'override_date' => $data['tanggal'],
        ]);

        return redirect()->route('home', ['tanggal' => $data['tanggal']])->with('status', 'Batas hari ini diubah.');
    }

    public function resetOverride(Request $request): RedirectResponse
    {
        $request->user()->budget?->update(['override_amount' => null, 'override_date' => null]);

        return redirect()->route('home', $this->dateQuery($request))->with('status', 'Batas kembali ke standar.');
    }

    private function dateQuery(Request $request): array
    {
        $date = $request->input('tanggal');

        return is_string($date) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) ? ['tanggal' => $date] : [];
    }
}
