<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Support\BudgetAdvisor;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\View\View;

class HomeController extends Controller
{
    public function __invoke(Request $request, BudgetAdvisor $advisor): View
    {
        $user = $request->user();
        $today = CarbonImmutable::today();
        $date = $this->parseDate($request->query('tanggal')) ?? $today;
        $budget = $user->budget()->first();

        return view('home', [
            'user' => $user,
            'date' => $date,
            'today' => $today,
            'budget' => $budget,
            'categories' => Category::query()->orderBy('sort')->get(),
            'expenses' => $user->expenses()
                ->with('category')
                ->where('spent_on', $date->toDateString())
                ->latest('id')
                ->get(),
            'summary' => $budget ? $advisor->summarize($budget, $date) : null,
        ]);
    }

    private function parseDate(mixed $value): ?CarbonImmutable
    {
        if (! is_string($value) || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
            return null;
        }

        try {
            return CarbonImmutable::createFromFormat('!Y-m-d', $value);
        } catch (\Throwable) {
            return null;
        }
    }
}
