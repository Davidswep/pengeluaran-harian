<?php

use App\Models\Budget;
use App\Models\Category;
use App\Models\Expense;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->makan = Category::create(['name' => 'Makan', 'sort' => 0]);
    $this->actingAs($this->user);
});

it('asks for a budget before anything else', function () {
    $this->get('/')->assertOk()->assertSee('Atur anggaran dulu')->assertDontSee('Catat pengeluaran');
});

it('saves a budget with a chosen period and parses rupiah input', function () {
    $this->post('/anggaran', ['amount' => 'Rp 700.000', 'period' => 'weekly'])->assertRedirect(route('home'));

    expect($this->user->fresh()->budget)->amount->toBe(700000)->period->toBe('weekly');
    $this->get('/')->assertSee('Catat pengeluaran')->assertSee('Rp 100.000');
});

it('rejects an unknown period or empty amount', function () {
    $this->post('/anggaran', ['amount' => '', 'period' => 'yearly'])->assertSessionHasErrorsIn('budget', ['amount', 'period']);
});

it('updates the existing budget instead of adding another', function () {
    Budget::create(['user_id' => $this->user->id, 'amount' => 100000, 'period' => 'daily']);
    $this->post('/anggaran', ['amount' => '2.000.000', 'period' => 'monthly']);

    expect(Budget::count())->toBe(1)->and($this->user->fresh()->budget->period)->toBe('monthly');
});

it('overrides today only and can reset', function () {
    Budget::create(['user_id' => $this->user->id, 'amount' => 700000, 'period' => 'weekly']);

    $this->post('/anggaran/hari-ini', ['override_amount' => '40.000', 'tanggal' => '2026-12-28'])
        ->assertRedirect(route('home', ['tanggal' => '2026-12-28']));
    $this->get('/?tanggal=2026-12-28')->assertSee('Rp 40.000')->assertSee('Khusus hari ini');
    $this->get('/?tanggal=2026-12-29')->assertDontSee('Kembalikan ke batas standar');

    $this->delete('/anggaran/hari-ini', ['tanggal' => '2026-12-28']);
    expect($this->user->fresh()->budget->override_amount)->toBeNull();
});

it('creates an expense with name, category, amount and date', function () {
    Budget::create(['user_id' => $this->user->id, 'amount' => 700000, 'period' => 'weekly']);

    $this->post('/pengeluaran', [
        'amount' => '25.000', 'name' => 'Nasi goreng', 'category_id' => $this->makan->id, 'spent_on' => now()->toDateString(),
    ])->assertRedirect()->assertSessionHas('status');

    $expense = Expense::first();
    expect($expense->amount)->toBe(25000)->and($expense->name)->toBe('Nasi goreng')->and($expense->user_id)->toBe($this->user->id);
    $this->get('/')->assertSee('Nasi goreng')->assertSee('Rp 25.000');
});

it('validates expense input in Indonesian', function () {
    $this->post('/pengeluaran', ['amount' => '', 'name' => '', 'spent_on' => now()->addDay()->toDateString()])
        ->assertSessionHasErrors(['amount', 'name', 'category_id', 'spent_on']);

    $this->from('/')->post('/pengeluaran', ['amount' => '0', 'name' => 'x', 'category_id' => $this->makan->id, 'spent_on' => now()->toDateString()])
        ->assertSessionHasErrors(['amount' => 'Jumlah harus lebih dari Rp 0.']);
});

it('edits and deletes an expense', function () {
    $expense = Expense::create([
        'user_id' => $this->user->id,
        'name' => 'Kopi',
        'category_id' => $this->makan->id,
        'amount' => 18000,
        'spent_on' => now()->toDateString(),
    ]);

    $this->get(route('expenses.edit', $expense))->assertOk()->assertSee('Kopi');

    $this->put(route('expenses.update', $expense), [
        'amount' => '20.000', 'name' => 'Kopi susu', 'category_id' => $this->makan->id, 'spent_on' => now()->toDateString(),
    ])->assertRedirect();
    expect($expense->fresh())->name->toBe('Kopi susu')->amount->toBe(20000);

    $this->delete(route('expenses.destroy', $expense))->assertRedirect();
    expect(Expense::count())->toBe(0);
});

it('shows saving advice when over the daily limit', function () {
    Budget::create(['user_id' => $this->user->id, 'amount' => 70000, 'period' => 'weekly']);
    Expense::create([
        'user_id' => $this->user->id,
        'name' => 'Sepatu',
        'category_id' => $this->makan->id,
        'amount' => 50000,
        'spent_on' => now()->toDateString(),
    ]);

    $this->get('/')->assertSee('Melebihi')->assertSee('di atas batas');
});

it('shows a helpful empty state', function () {
    Budget::create(['user_id' => $this->user->id, 'amount' => 70000, 'period' => 'weekly']);

    $this->get('/')->assertSee('Belum ada pengeluaran hari ini');
});

it('ignores a malformed date query', function () {
    Budget::create(['user_id' => $this->user->id, 'amount' => 70000, 'period' => 'weekly']);

    $this->get('/?tanggal=bukan-tanggal')->assertOk();
});
