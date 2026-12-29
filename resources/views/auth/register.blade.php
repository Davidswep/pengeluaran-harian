<x-layout title="Daftar">
    <main class="page-narrow auth-page">
        <div class="auth-head">
            <h1 class="auth-brand">Pengeluaran Harian</h1>
            <p class="auth-sub">Buat akun pribadi untuk menyimpan anggaran dan catatan pengeluaranmu.</p>
        </div>

        <section class="panel" aria-labelledby="register-title">
            <h2 class="panel-title" id="register-title">Daftar akun baru</h2>

            <form method="POST" action="{{ route('register.store') }}" class="stack" data-submit-lock novalidate>
                @csrf

                <div class="field">
                    <label for="name">Nama</label>
                    <input id="name" name="name" type="text" autocomplete="name" maxlength="80" autofocus required
                           placeholder="Nama panggilanmu" value="{{ old('name') }}"
                           @class(['is-invalid' => $errors->has('name')])
                           @if ($errors->has('name')) aria-invalid="true" aria-describedby="name-error" @endif>
                    @error('name') <p class="error" id="name-error">{{ $message }}</p> @enderror
                </div>

                <div class="field">
                    <label for="email">Email</label>
                    <input id="email" name="email" type="email" autocomplete="email" required
                           placeholder="nama@email.com" value="{{ old('email') }}"
                           @class(['is-invalid' => $errors->has('email')])
                           @if ($errors->has('email')) aria-invalid="true" aria-describedby="email-error" @endif>
                    @error('email') <p class="error" id="email-error">{{ $message }}</p> @enderror
                </div>

                <div class="field">
                    <label for="password">Kata sandi</label>
                    <div class="password-wrap">
                        <input id="password" name="password" type="password" autocomplete="new-password" required
                               placeholder="Minimal 8 karakter"
                               @class(['is-invalid' => $errors->has('password')])
                               @if ($errors->has('password')) aria-invalid="true" aria-describedby="password-error" @endif>
                        <button type="button" class="password-toggle" data-toggle-password="password" aria-label="Tampilkan kata sandi" aria-pressed="false">
                            <span data-icon-show><x-icon name="eye" /></span>
                            <span data-icon-hide hidden><x-icon name="eye-off" /></span>
                        </button>
                    </div>
                    @error('password') <p class="error" id="password-error">{{ $message }}</p> @enderror
                </div>

                <div class="field">
                    <label for="password_confirmation">Ulangi kata sandi</label>
                    <div class="password-wrap">
                        <input id="password_confirmation" name="password_confirmation" type="password" autocomplete="new-password" required
                               placeholder="Ketik ulang kata sandi">
                        <button type="button" class="password-toggle" data-toggle-password="password_confirmation" aria-label="Tampilkan kata sandi" aria-pressed="false">
                            <span data-icon-show><x-icon name="eye" /></span>
                            <span data-icon-hide hidden><x-icon name="eye-off" /></span>
                        </button>
                    </div>
                </div>

                <button type="submit" class="btn btn-primary" data-loading-label="Mendaftar..."><span>Daftar</span></button>
            </form>

            <p class="auth-switch">
                Sudah punya akun? <a href="{{ route('login') }}">Masuk di sini</a>
            </p>
        </section>
    </main>
</x-layout>
