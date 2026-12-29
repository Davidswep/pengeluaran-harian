<x-layout title="Masuk">
    <main class="page-narrow auth-page">
        <div class="auth-head">
            <h1 class="auth-brand">Pengeluaran Harian</h1>
            <p class="auth-sub">Catat pengeluaran harianmu, atur batas anggaran, dan pantau sisa uangmu.</p>
        </div>

        @if (session('status'))
            <div class="toast" role="status" data-toast>
                <span>{{ session('status') }}</span>
                <button type="button" class="toast-close" data-dismiss-toast aria-label="Tutup notifikasi"><x-icon name="close" /></button>
            </div>
        @endif

        <section class="panel" aria-labelledby="login-title">
            <h2 class="panel-title" id="login-title">Masuk ke akunmu</h2>

            <form method="POST" action="{{ route('login.store') }}" class="stack" data-submit-lock novalidate>
                @csrf

                <div class="field">
                    <label for="email">Email</label>
                    <input id="email" name="email" type="email" autocomplete="email" autofocus required
                           placeholder="nama@email.com" value="{{ old('email') }}"
                           @class(['is-invalid' => $errors->has('email')])
                           @if ($errors->has('email')) aria-invalid="true" aria-describedby="email-error" @endif>
                    @error('email') <p class="error" id="email-error">{{ $message }}</p> @enderror
                </div>

                <div class="field">
                    <label for="password">Kata sandi</label>
                    <div class="password-wrap">
                        <input id="password" name="password" type="password" autocomplete="current-password" required
                               placeholder="Masukkan kata sandi"
                               @class(['is-invalid' => $errors->has('password')])
                               @if ($errors->has('password')) aria-invalid="true" aria-describedby="password-error" @endif>
                        <button type="button" class="password-toggle" data-toggle-password="password" aria-label="Tampilkan kata sandi" aria-pressed="false">
                            <span data-icon-show><x-icon name="eye" /></span>
                            <span data-icon-hide hidden><x-icon name="eye-off" /></span>
                        </button>
                    </div>
                    @error('password') <p class="error" id="password-error">{{ $message }}</p> @enderror
                </div>

                <label class="checkbox">
                    <input type="checkbox" name="remember" value="1" @checked(old('remember'))>
                    <span>Ingat saya di perangkat ini</span>
                </label>

                <button type="submit" class="btn btn-primary" data-loading-label="Masuk..."><span>Masuk</span></button>
            </form>

            <p class="auth-switch">
                Belum punya akun? <a href="{{ route('register') }}">Daftar sekarang</a>
            </p>
        </section>
    </main>
</x-layout>
