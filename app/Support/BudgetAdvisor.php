<?php

namespace App\Support;

use App\Models\Budget;
use App\Models\Expense;
use Carbon\CarbonImmutable;

class BudgetAdvisor
{
    public const WARN_AT = 0.8;

    /**
     * Work out the allowance, spending and advice for a given day.
     *
     * @return array{
     *   start: CarbonImmutable, end: CarbonImmutable, days: int, daysLeft: int,
     *   defaultAllowance: int, allowance: int, overridden: bool,
     *   spentDay: int, spentPeriod: int, remaining: int,
     *   ratio: float, status: string, advice: ?string
     * }
     */
    public function summarize(Budget $budget, CarbonImmutable $date): array
    {
        $date = $date->startOfDay();

        [$start, $end] = match ($budget->period) {
            'daily' => [$date, $date],
            'weekly' => [$date->startOfWeek()->startOfDay(), $date->endOfWeek()->startOfDay()],
            default => [$date->startOfMonth()->startOfDay(), $date->endOfMonth()->startOfDay()],
        };

        $days = (int) $start->diffInDays($end) + 1;
        $daysLeft = (int) $date->diffInDays($end) + 1;

        $defaultAllowance = intdiv($budget->amount, $days);
        $overridden = $budget->override_amount !== null
            && $budget->override_date?->toDateString() === $date->toDateString();
        $allowance = $overridden ? $budget->override_amount : $defaultAllowance;

        $spentDay = (int) Expense::query()
            ->where('user_id', $budget->user_id)
            ->where('spent_on', $date->toDateString())
            ->sum('amount');
        $spentPeriod = (int) Expense::query()
            ->where('user_id', $budget->user_id)
            ->whereBetween('spent_on', [$start->toDateString(), $end->toDateString()])
            ->sum('amount');
        $remaining = $budget->amount - $spentPeriod;

        $ratio = $allowance > 0 ? $spentDay / $allowance : ($spentDay > 0 ? INF : 0.0);
        $status = $ratio > 1 ? 'over' : ($ratio >= self::WARN_AT ? 'warn' : 'ok');

        return [
            'start' => $start,
            'end' => $end,
            'days' => $days,
            'daysLeft' => $daysLeft,
            'defaultAllowance' => $defaultAllowance,
            'allowance' => $allowance,
            'overridden' => $overridden,
            'spentDay' => $spentDay,
            'spentPeriod' => $spentPeriod,
            'remaining' => $remaining,
            'ratio' => is_infinite($ratio) ? 1.0 : $ratio,
            'status' => $status,
            'advice' => $this->advice($budget, $date, $status, $allowance, $spentDay, $remaining, $daysLeft),
        ];
    }

    private function advice(Budget $budget, CarbonImmutable $date, string $status, int $allowance, int $spentDay, int $remaining, int $daysLeft): ?string
    {
        if ($status === 'ok') {
            return null;
        }

        if ($status === 'warn') {
            return 'Hampir mencapai batas. Sisa batas hari ini '.Rupiah::format($allowance - $spentDay).'.';
        }

        $parts = ['Pengeluaran '.Rupiah::format($spentDay - $allowance).' di atas batas.'];

        $top = Expense::query()
            ->where('user_id', $budget->user_id)
            ->where('spent_on', $date->toDateString())
            ->selectRaw('category_id, sum(amount) as total')
            ->groupBy('category_id')
            ->orderByDesc('total')
            ->with('category')
            ->first();

        if ($top) {
            $parts[] = $top->category->name.' paling besar ('.Rupiah::format((int) $top->total).'); coba kurangi yang tidak perlu.';
        }

        if ($budget->period !== 'daily') {
            if ($remaining < 0) {
                $parts[] = 'Anggaran '.mb_strtolower($budget->periodLabel()).' sudah terlampaui '.Rupiah::format(-$remaining).'. Tahan belanja tidak penting sampai periode berikutnya.';
            } elseif ($daysLeft > 1) {
                $left = $daysLeft - 1;
                $parts[] = 'Sisa '.Rupiah::format($remaining).' untuk '.$left.' hari lagi, sekitar '.Rupiah::format(intdiv($remaining, $left)).' per hari.';
            }
        }

        return implode(' ', $parts);
    }
}
