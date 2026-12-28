@use('App\Support\Rupiah')
@use('App\Models\Budget')
@php
    $date = $date->locale('id');
    $isToday = $date->isSameDay($today);
    $dayLabel = $isToday ? 'Hari ini' : $date->translatedFormat('l');
    $statusLabel = ['ok' => 'Aman', 'warn' => 'Hati-hati', 'over' => 'Melebihi'];
@endphp
<x-layout>
    <header class="topbar">
        <div class="topbar-brand">
            <h1 class="brand">Pengeluaran Harian</h1>
            <div class="user-menu">
                <span class="user-name">{{ $user->name }}</span>
                <form method="POST" action="{{ route('logout') }}" data-submit-lock>
                    @csrf
                    <button type="submit" class="logout-btn" data-loading-label="Keluar..."><span>Keluar</span></button>
                </form>
            </div>
        </div>
        @if ($budget)
            <div class="topbar-nav">
                @unless ($isToday)
                    <a class="today-link" href="{{ route('home') }}">Ke hari ini</a>
                @endunless
                <nav class="daynav" aria-label="Pilih hari">
                    <a href="{{ route('home', ['tanggal' => $date->subDay()->toDateString()]) }}" aria-label="Hari sebelumnya"><x-icon name="left" /></a>
                    <span>
                        <strong>{{ $dayLabel }}</strong>
                        <small>{{ $date->translatedFormat('j F Y') }}</small>
                    </span>
                    @if ($isToday)
                        <span class="daynav-spacer" aria-hidden="true"></span>
                    @else
                        <a href="{{ route('home', ['tanggal' => $date->addDay()->toDateString()]) }}" aria-label="Hari berikutnya"><x-icon name="right" /></a>
                    @endif
                </nav>
            </div>
        @endif
    </header>

    @if (session('status'))
        <div class="toast" role="status" data-toast>
            <span>{{ session('status') }}</span>
            <button type="button" class="toast-close" data-dismiss-toast aria-label="Tutup notifikasi"><x-icon name="close" /></button>
        </div>
    @endif

    @unless ($budget)
        <main class="page-narrow">
            <section class="panel">
                <h2 class="panel-title">Atur anggaran dulu</h2>
                <p class="muted intro-copy">Isi berapa anggaranmu dan untuk periode apa. Dari situ kami hitung batas pengeluaran harianmu.</p>
                @include('partials.budget-form', ['budget' => null, 'date' => $date])
            </section>
        </main>
    @else
        <main class="grid">
            <section class="panel area-entry" aria-labelledby="entry-title">
                <h2 class="panel-title" id="entry-title">Catat pengeluaran</h2>
                <x-expense-form :categories="$categories" :date="$date" :action="route('expenses.store')" />
            </section>

            <section class="panel area-status status-{{ $summary['status'] }}" aria-labelledby="status-title">
                <div class="status-head">
                    <h2 class="panel-title" id="status-title">{{ $isToday ? 'Hari ini' : $date->translatedFormat('j F') }}</h2>
                    <span class="badge badge-{{ $summary['status'] }}">{{ $statusLabel[$summary['status']] }}</span>
                </div>

                <p class="status-line">
                    <span class="amount">{{ Rupiah::format($summary['spentDay']) }}</span>
                    <span class="muted">
                        dari batas {{ Rupiah::format($summary['allowance']) }}
                        @if ($summary['overridden'])
                            <span class="override-tag">Khusus hari ini</span>
                        @endif
                    </span>
                </p>
                <div class="meter" role="progressbar" aria-label="Pemakaian batas harian"
                     aria-valuemin="0" aria-valuemax="100" aria-valuenow="{{ min(100, round($summary['ratio'] * 100)) }}">
                    <span style="width: {{ min(100, round($summary['ratio'] * 100)) }}%"></span>
                </div>

                <dl class="facts">
                    <div>
                        <dt>Anggaran {{ mb_strtolower($budget->periodLabel()) }}</dt>
                        <dd>{{ Rupiah::format($budget->amount) }}</dd>
                    </div>
                    <div>
                        <dt>{{ $summary['remaining'] < 0 ? 'Terlampaui' : 'Sisa periode' }}</dt>
                        <dd>{{ Rupiah::format(abs($summary['remaining'])) }}</dd>
                    </div>
                    @if ($budget->period !== 'daily')
                        <div>
                            <dt>Hari tersisa</dt>
                            <dd>{{ $summary['daysLeft'] }}</dd>
                        </div>
                    @endif
                </dl>

                @if ($summary['advice'])
                    <p class="advice" role="note">{{ $summary['advice'] }}</p>
                @endif

                <details class="settings" @if ($errors->getBag('budget')->any()) open @endif>
                    <summary>
                        <span>Atur anggaran</span>
                        <x-icon name="down" />
                    </summary>

                    <div class="settings-body">
                        @include('partials.budget-form', ['budget' => $budget, 'date' => $date])

                        <form method="POST" action="{{ route('budget.override') }}" class="stack override" data-submit-lock>
                            @csrf
                            <input type="hidden" name="tanggal" value="{{ $date->toDateString() }}">
                            <div class="field">
                                <label for="override_amount">Batas khusus {{ mb_strtolower($dayLabel) }}</label>
                                <div class="money">
                                    <span aria-hidden="true">Rp</span>
                                    <input id="override_amount" name="override_amount" type="text" inputmode="numeric" data-rupiah autocomplete="off"
                                           @class(['is-invalid' => $errors->getBag('budget')->has('override_amount')])
                                           @if ($errors->getBag('budget')->has('override_amount')) aria-invalid="true" aria-describedby="override-error" @endif
                                           value="{{ old('override_amount', number_format($summary['allowance'], 0, ',', '.')) }}">
                                </div>
                                <p class="hint">Hanya berlaku untuk tanggal ini. Standar: {{ Rupiah::format($summary['defaultAllowance']) }}.</p>
                                @if ($errors->getBag('budget')->has('override_amount')) <p class="error" id="override-error">{{ $errors->getBag('budget')->first('override_amount') }}</p> @endif
                            </div>
                            <button type="submit" class="btn btn-secondary" data-loading-label="Menyimpan..."><span>Ubah hanya hari ini</span></button>
                        </form>

                        @if ($summary['overridden'])
                            <form method="POST" action="{{ route('budget.override.reset') }}" data-submit-lock>
                                @csrf @method('DELETE')
                                <input type="hidden" name="tanggal" value="{{ $date->toDateString() }}">
                                <button type="submit" class="btn btn-ghost" data-loading-label="Mengembalikan..."><span>Kembalikan ke batas standar</span></button>
                            </form>
                        @endif
                    </div>
                </details>
            </section>

            <section class="panel area-list" aria-labelledby="list-title">
                <div class="status-head">
                    <h2 class="panel-title" id="list-title">Pengeluaran {{ mb_strtolower($dayLabel) }}</h2>
                    <span class="muted count-label">{{ $expenses->count() }} catatan</span>
                </div>

                @forelse ($expenses as $expense)
                    @if ($loop->first) <ul class="rows"> @endif
                    <li class="row">
                        <div class="row-main">
                            <p class="row-name">{{ $expense->name }}</p>
                            <p class="row-cat">{{ $expense->category->name }}</p>
                        </div>
                        <p class="row-amount">{{ Rupiah::format($expense->amount) }}</p>
                        <div class="row-actions">
                            <a class="icon-btn" href="{{ route('expenses.edit', $expense) }}" aria-label="Ubah {{ $expense->name }}"><x-icon name="edit" /></a>
                            <form method="POST" action="{{ route('expenses.destroy', $expense) }}" data-submit-lock>
                                @csrf @method('DELETE')
                                <button type="submit" class="icon-btn danger" data-confirm-delete data-loading-label="Menghapus..." aria-label="Hapus {{ $expense->name }}"><x-icon name="trash" /></button>
                            </form>
                        </div>
                    </li>
                    @if ($loop->last) </ul> @endif
                @empty
                    <div class="empty">
                        <p><strong>Belum ada pengeluaran {{ $isToday ? 'hari ini' : 'di tanggal ini' }}.</strong></p>
                        <p class="muted">Isi jumlah, nama produk, dan kategori di formulir, lalu tekan Simpan.</p>
                    </div>
                @endforelse

                @if ($expenses->isNotEmpty())
                    <p class="total"><span>Total</span> <strong>{{ Rupiah::format($summary['spentDay']) }}</strong></p>
                @endif
            </section>
        </main>
    @endunless
</x-layout>
