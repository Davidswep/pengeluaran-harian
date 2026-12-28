@php
    $periodValue = old('period', $budget?->period ?? 'weekly');
    $bag = $errors->getBag('budget');
@endphp
<form method="POST" action="{{ route('budget.save') }}" class="stack" data-submit-lock novalidate>
    @csrf
    <input type="hidden" name="tanggal" value="{{ $date->toDateString() }}">

    <fieldset class="field" @if ($bag->has('period')) aria-describedby="budget-period-error" @endif>
        <legend>Periode anggaran</legend>
        <div class="chips">
            @foreach (\App\Models\Budget::PERIODS as $value => $label)
                <label class="chip">
                    <input type="radio" name="period" value="{{ $value }}" @checked($periodValue === $value) required>
                    <span>{{ $label }}</span>
                </label>
            @endforeach
        </div>
        @if ($bag->has('period')) <p class="error" id="budget-period-error">{{ $bag->first('period') }}</p> @endif
    </fieldset>

    <div class="field">
        <label for="budget_amount">Jumlah anggaran</label>
        <div class="money">
            <span aria-hidden="true">Rp</span>
            <input id="budget_amount" name="amount" type="text" inputmode="numeric" autocomplete="off" data-rupiah
                   placeholder="500.000" @class(['is-invalid' => $bag->has('amount')])
                   @if ($bag->has('amount')) aria-invalid="true" aria-describedby="budget-amount-error" @endif
                   value="{{ old('amount') !== null && $bag->any() ? old('amount') : ($budget ? number_format($budget->amount, 0, ',', '.') : '') }}" required>
        </div>
        @if ($bag->has('amount')) <p class="error" id="budget-amount-error">{{ $bag->first('amount') }}</p> @endif
    </div>

    <button type="submit" class="btn btn-primary" data-loading-label="Menyimpan..."><span>{{ $budget ? 'Simpan anggaran' : 'Mulai' }}</span></button>
</form>
