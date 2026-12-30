# Pengeluaran Harian

Aplikasi pencatat pengeluaran harian berbahasa Indonesia (Rupiah) dengan batas pengeluaran harian otomatis, saran hemat, grafik saving 6 bulan, dan indikator konsistensi.

## Live Website (GitHub Pages + Supabase)

- **URL:** https://davidswep.github.io/pengeluaran-harian/
- **Frontend:** folder `docs/` (`index.html`, `app.css`, `app.js`, font lokal Plus Jakarta Sans)
- **Backend / Database:** Supabase Auth + PostgreSQL dengan Row Level Security (`supabase/schema.sql`)

## Fitur Utama

- **Autentikasi & isolasi data per akun:** daftar dengan verifikasi link email, masuk (limiter 5 kali gagal), lupa & reset kata sandi, dan tombol lihat/sembunyikan kata sandi.
- **Anggaran fleksibel:** pilih periode **Harian**, **Mingguan**, atau **Bulanan**; batas harian dihitung konsisten secara default dan bisa diubah khusus untuk hari ini saja.
- **Status & saran hemat:** indikator **Aman**, **Hati-hati**, dan **Melebihi** lengkap dengan saran hemat otomatis berdasarkan kategori terbesar.
- **Grafik saving 6 bulan:** tren hemat/defisit bulanan beserta status konsistensi (**Konsisten**, **Cukup konsisten**, **Belum konsisten**).
- **Catat cepat:** nominal format Rupiah otomatis, nama produk, 7 kategori, navigasi hari, ubah, dan hapus dua langkah.

## Menjalankan Versi Laravel Lokal

Aplikasi Laravel 13 (Blade + SQLite + Pest) juga tersedia di repository ini:

```bash
composer install
npm install && npm run build
php artisan migrate --seed
vendor/bin/pest
```
