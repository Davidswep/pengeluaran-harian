@props(['categories', 'expense' => null, 'date', 'action', 'method' => 'POST', 'submit' => 'Simpan', 'autofocus' => true])
<form method="POST" action="{{ $action }}" class="stack" data-submit-lock novalidate>
    @csrf
    @if ($method !== 'POST') @method($method) @endif

    <div class="field">
        <label for="amount">Jumlah</label>
        <div class="money">
            <span aria-hidden="true">Rp</span>
            <input id="amount" name="amount" type="text" inputmode="numeric" autocomplete="off" data-rupiah
                   placeholder="25.000" value="{{ old('amount', $expense?->amount ? number_format($expense->amount, 0, ',', '.') : '') }}"
                   @class(['is-invalid' => $errors->has('amount')]) @if ($autofocus) autofocus @endif
                   @if ($errors->has('amount')) aria-invalid="true" aria-describedby="amount-error" @endif required>
        </div>
        @error('amount') <p class="error" id="amount-error">{{ $message }}</p> @enderror
    </div>

    <div class="field">
        <label for="name">Nama produk</label>
        <input id="name" name="name" type="text" maxlength="100" autocomplete="off" placeholder="Nasi goreng"
               value="{{ old('name', $expense?->name) }}" @class(['is-invalid' => $errors->has('name')])
               @if ($errors->has('name')) aria-invalid="true" aria-describedby="name-error" @endif required>
        @error('name') <p class="error" id="name-error">{{ $message }}</p> @enderror
    </div>

    <fieldset class="field" @if ($errors->has('category_id')) aria-describedby="category-error" @endif>
        <legend>Kategori</legend>
        <div class="chips">
            @foreach ($categories as $category)
                <label class="chip">
                    <input type="radio" name="category_id" value="{{ $category->id }}"
                           @checked((string) old('category_id', $expense?->category_id) === (string) $category->id) required>
                    <span>{{ $category->name }}</span>
                </label>
            @endforeach
        </div>
        @error('category_id') <p class="error" id="category-error">{{ $message }}</p> @enderror
    </fieldset>

    <div class="field">
        <label for="spent_on">Tanggal</label>
        <input id="spent_on" name="spent_on" type="date" max="{{ now()->toDateString() }}"
               value="{{ old('spent_on', $expense?->spent_on?->toDateString() ?? $date->toDateString()) }}"
               @class(['is-invalid' => $errors->has('spent_on')])
               @if ($errors->has('spent_on')) aria-invalid="true" aria-describedby="spent-on-error" @endif required>
        @error('spent_on') <p class="error" id="spent-on-error">{{ $message }}</p> @enderror
    </div>

    <button type="submit" class="btn btn-primary" data-loading-label="Menyimpan..."><x-icon name="plus" /> <span>{{ $submit }}</span></button>
    {{ $slot }}
</form>
