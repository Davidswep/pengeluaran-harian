<?php

use App\Models\Budget;
use App\Models\Category;
use App\Models\Expense;
use App\Models\User;
use App\Support\BudgetAdvisor;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(Tests\TestCase::class, RefreshDatabase::class);

beforeEach(function () {
    $this->user = User::factory()->create();
});

function spend(User $user, int $amount, string $date, ?Category $category = null, string $name = 'Item'): Expense
{
    $category ??= Category::firstOrCreate(['name' => 'Makan']);

    return Expense::create([
        'user_id' => $user->id,
        'name' => $name,
        'category_id' => $category->id,
        'amount' => $amount,
        'spent_on' => $date,
    ]);
}

it('splits a weekly budget evenly over seven days by default', function () {
    $budget = Budget::create(['user_id' => $this->user->id, 'amount' => 700000, 'period' => 'weekly']);

    $summary = app(BudgetAdvisor::class)->summarize($budget, CarbonImmutable::parse('2026-12-30'));

    expect($summary['allowance'])->toBe(100000)
        ->and($summary['days'])->toBe(7)
        ->and($summary['start']->toDateString())->toBe('2026-12-28') // Monday
        ->and($summary['end']->toDateString())->toBe('2027-01-03')
        ->and($summary['daysLeft'])->toBe(5);
});

it('uses the days in the month for a monthly budget', function () {
    $budget = Budget::create(['user_id' => $this->user->id, 'amount' => 3100000, 'period' => 'monthly']);

    $summary = app(BudgetAdvisor::class)->summarize($budget, CarbonImmutable::parse('2026-12-10'));

    expect($summary['allowance'])->toBe(100000)->and($summary['days'])->toBe(31);
});

it('treats a daily budget as the allowance itself', function () {
    $budget = Budget::create(['user_id' => $this->user->id, 'amount' => 75000, 'period' => 'daily']);

    expect(app(BudgetAdvisor::class)->summarize($budget, CarbonImmutable::parse('2026-12-28'))['allowance'])->toBe(75000);
});

it('does not change the allowance when spending happens', function () {
    $budget = Budget::create(['user_id' => $this->user->id, 'amount' => 700000, 'period' => 'weekly']);
    spend($this->user, 250000, '2026-12-28');

    $summary = app(BudgetAdvisor::class)->summarize($budget, CarbonImmutable::parse('2026-12-29'));

    expect($summary['allowance'])->toBe(100000)->and($summary['remaining'])->toBe(450000);
});

it('applies a one-day override only to that date', function () {
    $budget = Budget::create([
        'user_id' => $this->user->id,
        'amount' => 700000,
        'period' => 'weekly',
        'override_amount' => 40000,
        'override_date' => '2026-12-29',
    ]);
    $advisor = app(BudgetAdvisor::class);

    expect($advisor->summarize($budget, CarbonImmutable::parse('2026-12-29')))
        ->allowance->toBe(40000)->overridden->toBeTrue()
        ->and($advisor->summarize($budget, CarbonImmutable::parse('2026-12-30')))
        ->allowance->toBe(100000)->overridden->toBeFalse();
});

it('reports ok, warn and over statuses', function () {
    $budget = Budget::create(['user_id' => $this->user->id, 'amount' => 70000, 'period' => 'weekly']); // 10.000 per day
    $advisor = app(BudgetAdvisor::class);
    $day = CarbonImmutable::parse('2026-12-28');

    spend($this->user, 5000, '2026-12-28');
    expect($advisor->summarize($budget, $day)['status'])->toBe('ok');

    spend($this->user, 3000, '2026-12-28'); // 8.000 = 80%
    expect($advisor->summarize($budget, $day)['status'])->toBe('warn');

    spend($this->user, 5000, '2026-12-28'); // 13.000
    $over = $advisor->summarize($budget, $day);
    expect($over['status'])->toBe('over')->and($over['advice'])->toContain('Rp 3.000')->toContain('Makan');
});

it('gives no advice while under the limit', function () {
    $budget = Budget::create(['user_id' => $this->user->id, 'amount' => 70000, 'period' => 'weekly']);
    spend($this->user, 1000, '2026-12-28');

    expect(app(BudgetAdvisor::class)->summarize($budget, CarbonImmutable::parse('2026-12-28'))['advice'])->toBeNull();
});

it('names the biggest category in saving advice and mentions the remaining days', function () {
    $budget = Budget::create(['user_id' => $this->user->id, 'amount' => 70000, 'period' => 'weekly']);
    $hiburan = Category::create(['name' => 'Hiburan']);
    spend($this->user, 30000, '2026-12-28', $hiburan, 'Bioskop');
    spend($this->user, 2000, '2026-12-28');

    $summary = app(BudgetAdvisor::class)->summarize($budget, CarbonImmutable::parse('2026-12-28'));

    expect($summary['advice'])->toContain('Hiburan')->toContain('6 hari lagi');
});

it('isolates spending totals per user', function () {
    $other = User::factory()->create();
    $budget = Budget::create(['user_id' => $this->user->id, 'amount' => 70000, 'period' => 'weekly']);
    spend($other, 99000, '2026-12-28');

    $summary = app(BudgetAdvisor::class)->summarize($budget, CarbonImmutable::parse('2026-12-28'));

    expect($summary['spentDay'])->toBe(0)->and($summary['spentPeriod'])->toBe(0);
});
