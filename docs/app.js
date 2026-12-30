(() => {
    const SUPABASE_URL = 'https://raqdnttpopptfgclrung.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_6ON-4Q0mzoas1BfODjXVTw_EahKUApv';

    const PENDING_VERIFY_KEY = 'pengeluaran_harian_pending_verify';
    const LOGIN_LIMIT_KEY = 'pengeluaran_harian_login_limit';
    const MAX_LOGIN_ATTEMPTS = 5;
    const LOCKOUT_MS = 5 * 60 * 1000; // 5 menit

    const CATEGORIES = ['Makan', 'Transport', 'Belanja', 'Tagihan', 'Hiburan', 'Kesehatan', 'Lainnya'];
    const PERIODS = { daily: 'Harian', weekly: 'Mingguan', monthly: 'Bulanan' };
    const STATUS_LABELS = { ok: 'Aman', warn: 'Hati-hati', over: 'Melebihi' };
    const WARN_AT = 0.8;

    const ICONS = {
        edit: '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M14.5 7.5l3 3"/></svg>',
        trash: '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/></svg>',
        left: '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 6l-6 6 6 6"/></svg>',
        right: '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 6l6 6-6 6"/></svg>',
        plus: '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
        down: '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
        close: '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>',
        eye: '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
        eyeOff: '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a17.5 17.5 0 0 1-3.2 4.3"/><path d="M6.6 6.6A17.3 17.3 0 0 0 2 12s3.5 7 10 7a10.4 10.4 0 0 0 5.4-1.5"/></svg>',
    };

    const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    const state = {
        booting: true,
        busy: false,
        user: null,
        budget: null,
        expenses: [],
        authMode: 'login', // 'login' | 'register' | 'verify' | 'forgot' | 'reset'
        recoveryMode: false,
        pendingEmail: loadPendingVerify(),
        resendCooldown: 0,
        authDraft: { name: '', email: '' },
        selectedDate: todayIso(),
        editingExpenseId: null,
        toast: null,
        bannerError: null,
        errors: {},
        settingsOpen: false,
    };

    function loadPendingVerify() {
        try {
            return localStorage.getItem(PENDING_VERIFY_KEY) || '';
        } catch (_) {
            return '';
        }
    }

    function savePendingVerify(email) {
        state.pendingEmail = email || '';
        try {
            if (email) localStorage.setItem(PENDING_VERIFY_KEY, email);
            else localStorage.removeItem(PENDING_VERIFY_KEY);
        } catch (_) {}
    }

    function loadLoginLimit() {
        try {
            const raw = localStorage.getItem(LOGIN_LIMIT_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                return {
                    attempts: Number(parsed.attempts) || 0,
                    lockedUntil: Number(parsed.lockedUntil) || 0,
                };
            }
        } catch (_) {}
        return { attempts: 0, lockedUntil: 0 };
    }

    function saveLoginLimit(data) {
        try {
            if (data.attempts === 0 && data.lockedUntil === 0) {
                localStorage.removeItem(LOGIN_LIMIT_KEY);
            } else {
                localStorage.setItem(LOGIN_LIMIT_KEY, JSON.stringify(data));
            }
        } catch (_) {}
    }

    function loginLockRemainingSec() {
        const limit = loadLoginLimit();
        if (limit.lockedUntil > Date.now()) {
            return Math.ceil((limit.lockedUntil - Date.now()) / 1000);
        }
        if (limit.lockedUntil > 0 && limit.lockedUntil <= Date.now()) {
            saveLoginLimit({ attempts: 0, lockedUntil: 0 });
        }
        return 0;
    }

    function formatCountdown(totalSec) {
        const m = Math.floor(totalSec / 60);
        const s = totalSec % 60;
        return m > 0 ? `${m} menit ${s} detik` : `${s} detik`;
    }

    let lockTimer = null;
    function ensureLockCountdown() {
        if (lockTimer) clearInterval(lockTimer);
        if (loginLockRemainingSec() <= 0) return;
        lockTimer = setInterval(() => {
            const rem = loginLockRemainingSec();
            const msgEl = document.querySelector('[data-lock-msg]');
            const btnEl = document.querySelector('#auth-form button[type="submit"]');
            if (rem <= 0) {
                clearInterval(lockTimer);
                lockTimer = null;
                render();
                return;
            }
            if (msgEl) msgEl.textContent = `Terlalu banyak percobaan masuk gagal. Coba lagi dalam ${formatCountdown(rem)}.`;
            if (btnEl instanceof HTMLButtonElement) btnEl.disabled = true;
        }, 1000);
    }

    function esc(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatNumber(n) {
        return Math.abs(Math.trunc(Number(n) || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }

    function formatCompactRupiah(amount) {
        const sign = amount > 0 ? '+' : (amount < 0 ? '-' : '');
        const abs = Math.abs(Math.trunc(Number(amount) || 0));
        if (abs >= 1000000) {
            const val = (abs / 1000000).toFixed(abs >= 10000000 ? 0 : 1).replace(/\.0$/, '').replace('.', ',');
            return `${sign}${val}jt`;
        }
        if (abs >= 1000) {
            const val = Math.round(abs / 1000);
            return `${sign}${val}rb`;
        }
        return `${sign}${abs}`;
    }

    function formatShortMonth(year, monthIndex) {
        return new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(new Date(year, monthIndex, 1));
    }

    function formatLongMonth(year, monthIndex) {
        return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(year, monthIndex, 1));
    }

    function buildMonthlySavings(budget, expenses, selectedIso) {
        const anchor = parseIso(selectedIso);
        const months = [];
        const budgetAmount = Number(budget.amount);

        for (let offset = 5; offset >= 0; offset--) {
            const d = new Date(anchor.getFullYear(), anchor.getMonth() - offset, 1);
            const y = d.getFullYear();
            const m = d.getMonth();
            const daysInMonth = new Date(y, m + 1, 0).getDate();
            const startIso = toIso(new Date(y, m, 1));
            const endIso = toIso(new Date(y, m, daysInMonth));

            const monthExpenses = expenses.filter((e) => e.spent_on >= startIso && e.spent_on <= endIso);
            const spent = monthExpenses.reduce((sum, e) => sum + Number(e.amount), 0);

            let monthlyBudget;
            if (budget.period === 'monthly') monthlyBudget = budgetAmount;
            else if (budget.period === 'weekly') monthlyBudget = Math.floor(budgetAmount / 7) * daysInMonth;
            else monthlyBudget = budgetAmount * daysInMonth;

            const hasData = monthExpenses.length > 0;
            const saving = hasData ? monthlyBudget - spent : null;

            months.push({
                key: `${y}-${String(m + 1).padStart(2, '0')}`,
                label: formatShortMonth(y, m),
                fullLabel: formatLongMonth(y, m),
                isCurrent: offset === 0,
                hasData,
                spent,
                monthlyBudget,
                saving,
                monthExpenses,
                daysInMonth,
            });
        }

        const activeMonths = months.filter((m) => m.hasData);
        const maxAbs = activeMonths.reduce((max, m) => Math.max(max, Math.abs(m.saving)), 0);
        const totalSaving = activeMonths.reduce((sum, m) => sum + m.saving, 0);

        let consistency = {
            level: 'neutral',
            label: 'Belum ada data',
            detail: 'Mulai catat pengeluaran untuk melihat tren saving bulanan dan konsistensimu.',
        };

        if (activeMonths.length >= 2) {
            const savedMonths = activeMonths.filter((m) => m.saving >= 0).length;
            const ratio = savedMonths / activeMonths.length;
            if (ratio >= 0.8) {
                consistency = {
                    level: 'ok',
                    label: 'Konsisten',
                    detail: `${savedMonths} dari ${activeMonths.length} bulan aktif berhasil hemat. Total saving: ${formatRupiah(totalSaving)}.`,
                };
            } else if (ratio >= 0.5) {
                consistency = {
                    level: 'warn',
                    label: 'Cukup konsisten',
                    detail: `${savedMonths} dari ${activeMonths.length} bulan aktif berhasil hemat. Jaga pengeluaran agar tetap di bawah anggaran.`,
                };
            } else {
                consistency = {
                    level: 'over',
                    label: 'Belum konsisten',
                    detail: `Baru ${savedMonths} dari ${activeMonths.length} bulan aktif yang hemat. Coba kurangi pengeluaran tidak penting.`,
                };
            }
        } else if (activeMonths.length === 1) {
            const m = activeMonths[0];
            const dailyLimit = Math.floor(m.monthlyBudget / m.daysInMonth);
            const byDay = {};
            for (const e of m.monthExpenses) {
                byDay[e.spent_on] = (byDay[e.spent_on] || 0) + Number(e.amount);
            }
            const dayTotals = Object.values(byDay);
            const okDays = dayTotals.filter((t) => t <= dailyLimit).length;
            const dayRatio = dayTotals.length ? okDays / dayTotals.length : 0;

            if (dayRatio >= 0.8 && m.saving >= 0) {
                consistency = {
                    level: 'ok',
                    label: 'Konsisten',
                    detail: `${okDays} dari ${dayTotals.length} hari tercatat di ${m.fullLabel} sesuai batas harian. Estimasi saving bulan ini: ${formatRupiah(m.saving)}.`,
                };
            } else if (dayRatio >= 0.5) {
                consistency = {
                    level: 'warn',
                    label: 'Cukup konsisten',
                    detail: `${okDays} dari ${dayTotals.length} hari tercatat di ${m.fullLabel} sesuai batas harian. Estimasi saving: ${formatRupiah(m.saving)}.`,
                };
            } else {
                consistency = {
                    level: 'over',
                    label: 'Belum konsisten',
                    detail: `Baru ${okDays} dari ${dayTotals.length} hari tercatat di ${m.fullLabel} yang sesuai batas harian.`,
                };
            }
        }

        return { months, maxAbs, consistency };
    }

    function formatRupiah(amount) {
        return `${amount < 0 ? '-' : ''}Rp ${formatNumber(amount)}`;
    }

    function parseRupiah(value) {
        const digits = String(value ?? '').replace(/\D/g, '');
        return digits === '' ? null : parseInt(digits, 10);
    }

    function todayIso() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function parseIso(iso) {
        const [y, m, d] = iso.split('-').map(Number);
        return new Date(y, m - 1, d);
    }

    function toIso(date) {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    }

    function addDays(iso, delta) {
        const d = parseIso(iso);
        d.setDate(d.getDate() + delta);
        return toIso(d);
    }

    function diffDays(startIso, endIso) {
        return Math.round((parseIso(endIso) - parseIso(startIso)) / 86400000);
    }

    function formatIndonesianDate(iso, withYear = true) {
        return new Intl.DateTimeFormat('id-ID', withYear
            ? { day: 'numeric', month: 'long', year: 'numeric' }
            : { day: 'numeric', month: 'long' }
        ).format(parseIso(iso));
    }

    function dayLabel(iso) {
        if (iso === todayIso()) return 'Hari ini';
        const raw = new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(parseIso(iso));
        return raw.charAt(0).toUpperCase() + raw.slice(1);
    }

    function displayName(user) {
        return user?.user_metadata?.name || user?.email?.split('@')[0] || 'Pengguna';
    }

    function periodBounds(period, dateIso) {
        const d = parseIso(dateIso);
        if (period === 'daily') return [dateIso, dateIso];
        if (period === 'weekly') {
            const dow = (d.getDay() + 6) % 7;
            const start = addDays(dateIso, -dow);
            return [start, addDays(start, 6)];
        }
        return [
            toIso(new Date(d.getFullYear(), d.getMonth(), 1)),
            toIso(new Date(d.getFullYear(), d.getMonth() + 1, 0)),
        ];
    }

    function summarize(budget, expenses, dateIso) {
        const [startIso, endIso] = periodBounds(budget.period, dateIso);
        const days = diffDays(startIso, endIso) + 1;
        const daysLeft = diffDays(dateIso, endIso) + 1;

        const budgetAmount = Number(budget.amount);
        const defaultAllowance = Math.floor(budgetAmount / days);
        const overridden = budget.override_amount !== null && budget.override_amount !== undefined && budget.override_date === dateIso;
        const allowance = overridden ? Number(budget.override_amount) : defaultAllowance;

        const dayExpenses = expenses.filter((e) => e.spent_on === dateIso);
        const spentDay = dayExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
        const spentPeriod = expenses
            .filter((e) => e.spent_on >= startIso && e.spent_on <= endIso)
            .reduce((sum, e) => sum + Number(e.amount), 0);
        const remaining = budgetAmount - spentPeriod;

        const ratio = allowance > 0 ? spentDay / allowance : (spentDay > 0 ? Infinity : 0);
        const status = ratio > 1 ? 'over' : (ratio >= WARN_AT ? 'warn' : 'ok');

        let advice = null;
        if (status === 'warn') {
            advice = `Hampir mencapai batas. Sisa batas hari ini ${formatRupiah(allowance - spentDay)}.`;
        } else if (status === 'over') {
            const parts = [`Pengeluaran ${formatRupiah(spentDay - allowance)} di atas batas.`];
            const byCat = {};
            for (const e of dayExpenses) {
                byCat[e.category] = (byCat[e.category] || 0) + Number(e.amount);
            }
            const topEntry = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
            if (topEntry) {
                parts.push(`${topEntry[0]} paling besar (${formatRupiah(topEntry[1])}); coba kurangi yang tidak perlu.`);
            }
            if (budget.period !== 'daily') {
                if (remaining < 0) {
                    parts.push(`Anggaran ${PERIODS[budget.period].toLowerCase()} sudah terlampaui ${formatRupiah(-remaining)}. Tahan belanja tidak penting sampai periode berikutnya.`);
                } else if (daysLeft > 1) {
                    const left = daysLeft - 1;
                    parts.push(`Sisa ${formatRupiah(remaining)} untuk ${left} hari lagi, sekitar ${formatRupiah(Math.floor(remaining / left))} per hari.`);
                }
            }
            advice = parts.join(' ');
        }

        return {
            days,
            daysLeft,
            defaultAllowance,
            allowance,
            overridden,
            spentDay,
            spentPeriod,
            remaining,
            ratio: Number.isFinite(ratio) ? ratio : 1,
            status,
            advice,
            dayExpenses,
        };
    }

    function friendlyError(err) {
        const msg = String(err?.message || '');
        if (/invalid login credentials/i.test(msg)) return 'Email atau kata sandi salah.';
        if (/email not confirmed/i.test(msg)) return 'Email belum diverifikasi. Masukkan kode OTP dari emailmu.';
        if (/token has expired|invalid.*otp|otp.*expired|invalid.*token/i.test(msg)) return 'Kode OTP salah atau sudah kedaluwarsa. Coba kirim ulang kode.';
        if (/rate limit|for security purposes/i.test(msg)) return 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.';
        if (/user already registered/i.test(msg)) return 'Akun sudah terdaftar. Silakan masuk.';
        if (/password should be at least/i.test(msg)) return 'Kata sandi minimal 6 karakter.';
        if (/relation .* does not exist|schema cache/i.test(msg)) {
            return 'Tabel database belum dibuat di Supabase. Jalankan file supabase/schema.sql di SQL Editor Supabase dulu.';
        }
        return msg || 'Terjadi kesalahan. Coba lagi sebentar.';
    }

    let cooldownTimer = null;
    function startResendCooldown(seconds = 60) {
        state.resendCooldown = seconds;
        if (cooldownTimer) clearInterval(cooldownTimer);
        cooldownTimer = setInterval(() => {
            state.resendCooldown = Math.max(0, state.resendCooldown - 1);
            if (state.resendCooldown === 0) {
                clearInterval(cooldownTimer);
                cooldownTimer = null;
            }
            const btn = document.querySelector('[data-resend-otp]');
            if (btn instanceof HTMLButtonElement) {
                btn.disabled = state.busy || state.resendCooldown > 0;
                btn.textContent = state.resendCooldown > 0
                    ? `Kirim ulang email (${state.resendCooldown} dtk)`
                    : 'Kirim ulang email';
            }
            const forgotBtn = document.querySelector('#forgot-form button[type="submit"]');
            if (forgotBtn instanceof HTMLButtonElement) {
                forgotBtn.disabled = state.busy || state.resendCooldown > 0;
                const span = forgotBtn.querySelector('span');
                if (span) {
                    span.textContent = state.resendCooldown > 0
                        ? `Tunggu ${state.resendCooldown} detik`
                        : 'Kirim link reset';
                }
            }
        }, 1000);
    }

    async function loadUserData() {
        if (!state.user) {
            state.budget = null;
            state.expenses = [];
            return;
        }
        state.bannerError = null;
        const { data: budget, error: budgetErr } = await sb
            .from('budgets')
            .select('*')
            .eq('user_id', state.user.id)
            .maybeSingle();

        if (budgetErr) {
            state.bannerError = friendlyError(budgetErr);
            return;
        }

        state.budget = budget || null;
        if (!state.budget) {
            state.expenses = [];
            return;
        }

        const [periodStart, periodEnd] = periodBounds(state.budget.period, state.selectedDate);
        const anchor = parseIso(state.selectedDate);
        const sixMonthsStart = toIso(new Date(anchor.getFullYear(), anchor.getMonth() - 5, 1));
        const monthEnd = toIso(new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0));
        const fetchStart = sixMonthsStart < periodStart ? sixMonthsStart : periodStart;
        const fetchEnd = monthEnd > periodEnd ? monthEnd : periodEnd;

        const { data: expenses, error: expErr } = await sb
            .from('expenses')
            .select('*')
            .eq('user_id', state.user.id)
            .gte('spent_on', fetchStart)
            .lte('spent_on', fetchEnd)
            .order('id', { ascending: false });

        if (expErr) {
            state.bannerError = friendlyError(expErr);
            return;
        }
        state.expenses = expenses || [];
    }

    function renderNotices() {
        let html = '';
        if (state.toast) {
            html += `
                <div class="toast" role="status" data-toast>
                    <span>${esc(state.toast)}</span>
                    <button type="button" class="toast-close" data-dismiss-toast aria-label="Tutup notifikasi">${ICONS.close}</button>
                </div>
            `;
        }
        if (state.bannerError) {
            html += `<p class="advice" style="margin:0 0 1rem; border-color:var(--over); color:var(--over);" role="alert">${esc(state.bannerError)}</p>`;
        }
        return html;
    }

    function renderAuth() {
        const err = state.errors;

        if (state.recoveryMode || state.authMode === 'reset') {
            return `
                <main class="page-narrow auth-page">
                    <div class="auth-head">
                        <h1 class="auth-brand">Pengeluaran Harian</h1>
                        <p class="auth-sub">Buat kata sandi baru untuk akunmu.</p>
                    </div>

                    ${renderNotices()}

                    <section class="panel" aria-labelledby="reset-title">
                        <h2 class="panel-title" id="reset-title">Atur kata sandi baru</h2>

                        <form id="reset-form" class="stack" novalidate>
                            <div class="field">
                                <label for="new_password">Kata sandi baru</label>
                                <div class="password-wrap">
                                    <input id="new_password" name="password" type="password" autocomplete="new-password" autofocus required
                                           placeholder="Minimal 6 karakter" class="${err.password ? 'is-invalid' : ''}">
                                    <button type="button" class="password-toggle" data-toggle-password="new_password" aria-label="Tampilkan kata sandi" aria-pressed="false">${ICONS.eye}</button>
                                </div>
                                ${err.password ? `<p class="error">${esc(err.password)}</p>` : ''}
                            </div>

                            <div class="field">
                                <label for="new_password_confirmation">Ulangi kata sandi baru</label>
                                <div class="password-wrap">
                                    <input id="new_password_confirmation" name="password_confirmation" type="password" autocomplete="new-password" required
                                           placeholder="Ketik ulang kata sandi baru" class="${err.password_confirmation ? 'is-invalid' : ''}">
                                    <button type="button" class="password-toggle" data-toggle-password="new_password_confirmation" aria-label="Tampilkan kata sandi" aria-pressed="false">${ICONS.eye}</button>
                                </div>
                                ${err.password_confirmation ? `<p class="error">${esc(err.password_confirmation)}</p>` : ''}
                            </div>

                            <button type="submit" class="btn btn-primary" ${state.busy ? 'disabled' : ''}>
                                <span>${state.busy ? 'Menyimpan...' : 'Simpan kata sandi baru'}</span>
                            </button>
                        </form>

                        <p class="auth-switch">
                            <a href="#login" data-cancel-reset>Batal dan kembali ke masuk</a>
                        </p>
                    </section>
                </main>
            `;
        }

        if (state.authMode === 'forgot') {
            return `
                <main class="page-narrow auth-page">
                    <div class="auth-head">
                        <h1 class="auth-brand">Pengeluaran Harian</h1>
                        <p class="auth-sub">Masukkan email akunmu untuk menerima link reset kata sandi.</p>
                    </div>

                    ${renderNotices()}

                    <section class="panel" aria-labelledby="forgot-title">
                        <h2 class="panel-title" id="forgot-title">Lupa kata sandi</h2>

                        <form id="forgot-form" class="stack" novalidate>
                            <div class="field">
                                <label for="forgot_email">Email</label>
                                <input id="forgot_email" name="email" type="email" autocomplete="email" autofocus required
                                       placeholder="nama@email.com" value="${esc(state.authDraft.email)}" class="${err.email ? 'is-invalid' : ''}">
                                ${err.email ? `<p class="error">${esc(err.email)}</p>` : ''}
                            </div>

                            <button type="submit" class="btn btn-primary" ${state.busy || state.resendCooldown > 0 ? 'disabled' : ''}>
                                <span>${state.busy ? 'Mengirim...' : (state.resendCooldown > 0 ? `Tunggu ${state.resendCooldown} detik` : 'Kirim link reset')}</span>
                            </button>
                        </form>

                        <p class="auth-switch">
                            Ingat kata sandimu? <a href="#login" data-switch-auth="login">Kembali ke masuk</a>
                        </p>
                    </section>
                </main>
            `;
        }

        if (state.authMode === 'verify' || state.pendingEmail) {
            return `
                <main class="page-narrow auth-page">
                    <div class="auth-head">
                        <h1 class="auth-brand">Pengeluaran Harian</h1>
                        <p class="auth-sub">Verifikasi email wajib diselesaikan sebelum masuk.</p>
                    </div>

                    ${renderNotices()}

                    <section class="panel" aria-labelledby="verify-title">
                        <h2 class="panel-title" id="verify-title">Cek email untuk verifikasi</h2>
                        <p class="muted intro-copy">
                            Kami sudah mengirim <strong>link konfirmasi</strong> ke <strong>${esc(state.pendingEmail)}</strong>. Buka kotak masuk (atau folder Spam), lalu klik <strong>Confirm email address</strong>. Halaman ini akan terbuka otomatis setelah email diverifikasi.
                        </p>

                        <div class="otp-actions">
                            <button type="button" class="btn btn-primary" data-check-verify ${state.busy ? 'disabled' : ''}>
                                <span>${state.busy ? 'Memeriksa...' : 'Periksa status verifikasi'}</span>
                            </button>
                            <button type="button" class="btn btn-secondary" data-resend-otp ${state.busy || state.resendCooldown > 0 ? 'disabled' : ''}>
                                ${state.resendCooldown > 0 ? `Kirim ulang email (${state.resendCooldown} dtk)` : 'Kirim ulang email'}
                            </button>
                        </div>
                    </section>
                </main>
            `;
        }

        const isRegister = state.authMode === 'register';
        const lockSec = !isRegister ? loginLockRemainingSec() : 0;
        return `
            <main class="page-narrow auth-page">
                <div class="auth-head">
                    <h1 class="auth-brand">Pengeluaran Harian</h1>
                    <p class="auth-sub">${isRegister
                        ? 'Buat akun pribadi agar anggaran dan catatanmu tersimpan aman di cloud.'
                        : 'Catat pengeluaran harianmu, atur batas anggaran, dan pantau sisa uangmu dari perangkat mana saja.'
                    }</p>
                </div>

                ${renderNotices()}

                <section class="panel" aria-labelledby="auth-title">
                    <h2 class="panel-title" id="auth-title">${isRegister ? 'Daftar akun baru' : 'Masuk ke akunmu'}</h2>

                    <form id="auth-form" class="stack" novalidate>
                        ${isRegister ? `
                            <div class="field">
                                <label for="name">Nama</label>
                                <input id="name" name="name" type="text" autocomplete="name" maxlength="80" autofocus required
                                       placeholder="Nama panggilanmu" value="${esc(state.authDraft.name)}" class="${err.name ? 'is-invalid' : ''}">
                                ${err.name ? `<p class="error">${esc(err.name)}</p>` : ''}
                            </div>
                        ` : ''}

                        <div class="field">
                            <label for="email">Email</label>
                            <input id="email" name="email" type="email" autocomplete="email" ${isRegister ? '' : 'autofocus'} required
                                   placeholder="nama@email.com" value="${esc(state.authDraft.email)}" class="${err.email ? 'is-invalid' : ''}">
                            ${err.email ? `<p class="error">${esc(err.email)}</p>` : ''}
                        </div>

                        <div class="field">
                            <label for="password">Kata sandi</label>
                            <div class="password-wrap">
                                <input id="password" name="password" type="password" autocomplete="${isRegister ? 'new-password' : 'current-password'}" required
                                       placeholder="${isRegister ? 'Minimal 6 karakter' : 'Masukkan kata sandi'}" class="${err.password ? 'is-invalid' : ''}">
                                <button type="button" class="password-toggle" data-toggle-password="password" aria-label="Tampilkan kata sandi" aria-pressed="false">${ICONS.eye}</button>
                            </div>
                            ${err.password ? `<p class="error">${esc(err.password)}</p>` : ''}
                        </div>

                        ${isRegister ? `
                            <div class="field">
                                <label for="password_confirmation">Ulangi kata sandi</label>
                                <div class="password-wrap">
                                    <input id="password_confirmation" name="password_confirmation" type="password" autocomplete="new-password" required
                                           placeholder="Ketik ulang kata sandi" class="${err.password_confirmation ? 'is-invalid' : ''}">
                                    <button type="button" class="password-toggle" data-toggle-password="password_confirmation" aria-label="Tampilkan kata sandi" aria-pressed="false">${ICONS.eye}</button>
                                </div>
                                ${err.password_confirmation ? `<p class="error">${esc(err.password_confirmation)}</p>` : ''}
                            </div>
                        ` : ''}

                        ${lockSec > 0 ? `
                            <p class="error" data-lock-msg role="alert">Terlalu banyak percobaan masuk gagal. Coba lagi dalam ${formatCountdown(lockSec)}.</p>
                        ` : ''}

                        <button type="submit" class="btn btn-primary" ${state.busy || lockSec > 0 ? 'disabled' : ''}>
                            <span>${state.busy ? 'Memproses...' : (isRegister ? 'Daftar' : 'Masuk')}</span>
                        </button>
                    </form>

                    <div class="auth-switch">
                        <p>
                            ${isRegister
                                ? 'Sudah punya akun? <a href="#login" data-switch-auth="login">Masuk di sini</a>'
                                : 'Belum punya akun? <a href="#register" data-switch-auth="register">Daftar sekarang</a>'
                            }
                        </p>
                        ${isRegister ? '' : `
                            <p class="auth-forgot">
                                <a href="#forgot" data-switch-auth="forgot">Lupa kata sandi?</a>
                            </p>
                        `}
                    </div>
                </section>
            </main>
        `;
    }

    function renderBudgetForm(budget) {
        const err = state.errors;
        const selectedPeriod = budget?.period || 'weekly';
        return `
            <form id="budget-form" class="stack" novalidate>
                <fieldset class="field">
                    <legend>Periode anggaran</legend>
                    <div class="chips">
                        ${Object.entries(PERIODS).map(([val, label]) => `
                            <label class="chip">
                                <input type="radio" name="period" value="${val}" ${selectedPeriod === val ? 'checked' : ''} required>
                                <span>${label}</span>
                            </label>
                        `).join('')}
                    </div>
                    ${err.budgetPeriod ? `<p class="error">${esc(err.budgetPeriod)}</p>` : ''}
                </fieldset>

                <div class="field">
                    <label for="budget_amount">Jumlah anggaran</label>
                    <div class="money">
                        <span aria-hidden="true">Rp</span>
                        <input id="budget_amount" name="amount" type="text" inputmode="numeric" autocomplete="off" data-rupiah
                               placeholder="500.000" class="${err.budgetAmount ? 'is-invalid' : ''}"
                               value="${budget ? formatNumber(budget.amount) : ''}" required>
                    </div>
                    ${err.budgetAmount ? `<p class="error">${esc(err.budgetAmount)}</p>` : ''}
                </div>

                <button type="submit" class="btn btn-primary" ${state.busy ? 'disabled' : ''}>
                    <span>${state.busy ? 'Menyimpan...' : (budget ? 'Simpan anggaran' : 'Mulai')}</span>
                </button>
            </form>
        `;
    }

    function renderExpenseForm(expense) {
        const err = state.errors;
        const isEdit = Boolean(expense);
        return `
            <form id="expense-form" class="stack" novalidate>
                <div class="field">
                    <label for="amount">Jumlah</label>
                    <div class="money">
                        <span aria-hidden="true">Rp</span>
                        <input id="amount" name="amount" type="text" inputmode="numeric" autocomplete="off" data-rupiah
                               placeholder="25.000" value="${expense ? formatNumber(expense.amount) : ''}"
                               class="${err.amount ? 'is-invalid' : ''}" autofocus required>
                    </div>
                    ${err.amount ? `<p class="error">${esc(err.amount)}</p>` : ''}
                </div>

                <div class="field">
                    <label for="name">Nama produk</label>
                    <input id="name" name="name" type="text" maxlength="100" autocomplete="off" placeholder="Nasi goreng"
                           value="${expense ? esc(expense.name) : ''}" class="${err.name ? 'is-invalid' : ''}" required>
                    ${err.name ? `<p class="error">${esc(err.name)}</p>` : ''}
                </div>

                <fieldset class="field">
                    <legend>Kategori</legend>
                    <div class="chips">
                        ${CATEGORIES.map((cat) => `
                            <label class="chip">
                                <input type="radio" name="category" value="${esc(cat)}" ${expense && expense.category === cat ? 'checked' : ''} required>
                                <span>${esc(cat)}</span>
                            </label>
                        `).join('')}
                    </div>
                    ${err.category ? `<p class="error">${esc(err.category)}</p>` : ''}
                </fieldset>

                <div class="field">
                    <label for="spent_on">Tanggal</label>
                    <input id="spent_on" name="spent_on" type="date" max="${todayIso()}"
                           value="${expense ? expense.spent_on : state.selectedDate}" class="${err.spentOn ? 'is-invalid' : ''}" required>
                    ${err.spentOn ? `<p class="error">${esc(err.spentOn)}</p>` : ''}
                </div>

                <button type="submit" class="btn btn-primary" ${state.busy ? 'disabled' : ''}>
                    ${ICONS.plus} <span>${state.busy ? 'Menyimpan...' : (isEdit ? 'Simpan perubahan' : 'Simpan')}</span>
                </button>
                ${isEdit ? '<button type="button" class="btn btn-ghost" data-cancel-edit>Batal</button>' : ''}
            </form>
        `;
    }

    function renderHome() {
        const isToday = state.selectedDate === todayIso();
        const label = dayLabel(state.selectedDate);
        const budget = state.budget;
        const editing = state.editingExpenseId
            ? state.expenses.find((e) => String(e.id) === String(state.editingExpenseId)) || null
            : null;

        if (editing) {
            return `
                <main class="page-narrow">
                    ${renderNotices()}
                    <section class="panel">
                        <h1 class="panel-title">Ubah pengeluaran</h1>
                        ${renderExpenseForm(editing)}
                    </section>
                </main>
            `;
        }

        const header = `
            <header class="topbar">
                <div class="topbar-brand">
                    <h1 class="brand">Pengeluaran Harian</h1>
                    <div class="user-menu">
                        <span class="user-name">${esc(displayName(state.user))}</span>
                        <button type="button" class="logout-btn" data-logout ${state.busy ? 'disabled' : ''}>Keluar</button>
                    </div>
                </div>
                ${budget ? `
                    <div class="topbar-nav">
                        ${isToday ? '' : '<button type="button" class="today-link" data-go-today>Ke hari ini</button>'}
                        <nav class="daynav" aria-label="Pilih hari">
                            <a href="#prev" data-day-step="-1" aria-label="Hari sebelumnya">${ICONS.left}</a>
                            <span>
                                <strong>${esc(label)}</strong>
                                <small>${esc(formatIndonesianDate(state.selectedDate))}</small>
                            </span>
                            ${isToday
                                ? '<span class="daynav-spacer" aria-hidden="true"></span>'
                                : `<a href="#next" data-day-step="1" aria-label="Hari berikutnya">${ICONS.right}</a>`
                            }
                        </nav>
                    </div>
                ` : ''}
            </header>
        `;

        if (!budget) {
            return `
                ${header}
                ${renderNotices()}
                <main class="page-narrow">
                    <section class="panel">
                        <h2 class="panel-title">Atur anggaran dulu</h2>
                        <p class="muted intro-copy">Isi berapa anggaranmu dan untuk periode apa. Dari situ kami hitung batas pengeluaran harianmu.</p>
                        ${renderBudgetForm(null)}
                    </section>
                </main>
            `;
        }

        const summary = summarize(budget, state.expenses, state.selectedDate);
        const monthly = buildMonthlySavings(budget, state.expenses, state.selectedDate);
        const pct = Math.min(100, Math.round(summary.ratio * 100));
        const err = state.errors;

        return `
            ${header}
            ${renderNotices()}
            <main class="grid">
                <section class="panel area-entry" aria-labelledby="entry-title">
                    <h2 class="panel-title" id="entry-title">Catat pengeluaran</h2>
                    ${renderExpenseForm(null)}
                </section>

                <section class="panel area-status status-${summary.status}" aria-labelledby="status-title">
                    <div class="status-head">
                        <h2 class="panel-title" id="status-title">${isToday ? 'Hari ini' : esc(formatIndonesianDate(state.selectedDate, false))}</h2>
                        <span class="badge badge-${summary.status}">${STATUS_LABELS[summary.status]}</span>
                    </div>

                    <p class="status-line">
                        <span class="amount">${formatRupiah(summary.spentDay)}</span>
                        <span class="muted">
                            dari batas ${formatRupiah(summary.allowance)}
                            ${summary.overridden ? '<span class="override-tag">Khusus hari ini</span>' : ''}
                        </span>
                    </p>
                    <div class="meter" role="progressbar" aria-label="Pemakaian batas harian"
                         aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">
                        <span style="width: ${pct}%"></span>
                    </div>

                    <dl class="facts">
                        <div>
                            <dt>Anggaran ${PERIODS[budget.period].toLowerCase()}</dt>
                            <dd>${formatRupiah(Number(budget.amount))}</dd>
                        </div>
                        <div>
                            <dt>${summary.remaining < 0 ? 'Terlampaui' : 'Sisa periode'}</dt>
                            <dd>${formatRupiah(Math.abs(summary.remaining))}</dd>
                        </div>
                        ${budget.period !== 'daily' ? `
                            <div>
                                <dt>Hari tersisa</dt>
                                <dd>${summary.daysLeft}</dd>
                            </div>
                        ` : ''}
                    </dl>

                    ${summary.advice ? `<p class="advice" role="note">${esc(summary.advice)}</p>` : ''}

                    <details class="settings" ${state.settingsOpen ? 'open' : ''}>
                        <summary>
                            <span>Atur anggaran</span>
                            ${ICONS.down}
                        </summary>

                        <div class="settings-body">
                            ${renderBudgetForm(budget)}

                            <form id="override-form" class="stack override" novalidate>
                                <div class="field">
                                    <label for="override_amount">Batas khusus ${esc(label.toLowerCase())}</label>
                                    <div class="money">
                                        <span aria-hidden="true">Rp</span>
                                        <input id="override_amount" name="override_amount" type="text" inputmode="numeric" data-rupiah autocomplete="off"
                                               class="${err.overrideAmount ? 'is-invalid' : ''}"
                                               value="${formatNumber(summary.allowance)}">
                                    </div>
                                    <p class="hint">Hanya berlaku untuk tanggal ini. Standar: ${formatRupiah(summary.defaultAllowance)}.</p>
                                    ${err.overrideAmount ? `<p class="error">${esc(err.overrideAmount)}</p>` : ''}
                                </div>
                                <button type="submit" class="btn btn-secondary" ${state.busy ? 'disabled' : ''}>
                                    <span>${state.busy ? 'Menyimpan...' : 'Ubah hanya hari ini'}</span>
                                </button>
                            </form>

                            ${summary.overridden ? `
                                <button type="button" class="btn btn-ghost" data-reset-override ${state.busy ? 'disabled' : ''}>Kembalikan ke batas standar</button>
                            ` : ''}
                        </div>
                    </details>
                </section>

                <section class="panel area-list" aria-labelledby="list-title">
                    <div class="status-head">
                        <h2 class="panel-title" id="list-title">Pengeluaran ${esc(label.toLowerCase())}</h2>
                        <span class="muted count-label">${summary.dayExpenses.length} catatan</span>
                    </div>

                    ${summary.dayExpenses.length ? `
                        <ul class="rows">
                            ${summary.dayExpenses.map((e) => `
                                <li class="row">
                                    <div class="row-main">
                                        <p class="row-name">${esc(e.name)}</p>
                                        <p class="row-cat">${esc(e.category)}</p>
                                    </div>
                                    <p class="row-amount">${formatRupiah(Number(e.amount))}</p>
                                    <div class="row-actions">
                                        <button type="button" class="icon-btn" data-edit-id="${esc(e.id)}" aria-label="Ubah ${esc(e.name)}">${ICONS.edit}</button>
                                        <button type="button" class="icon-btn danger" data-delete-id="${esc(e.id)}" aria-label="Hapus ${esc(e.name)}">${ICONS.trash}</button>
                                    </div>
                                </li>
                            `).join('')}
                        </ul>
                        <p class="total"><span>Total</span> <strong>${formatRupiah(summary.spentDay)}</strong></p>
                    ` : `
                        <div class="empty">
                            <p><strong>Belum ada pengeluaran ${isToday ? 'hari ini' : 'di tanggal ini'}.</strong></p>
                            <p class="muted">Isi jumlah, nama produk, dan kategori di formulir, lalu tekan Simpan.</p>
                        </div>
                    `}
                </section>

                <section class="panel area-chart" aria-labelledby="chart-title">
                    <div class="status-head">
                        <h2 class="panel-title" id="chart-title">Grafik saving 6 bulan</h2>
                        <span class="badge badge-${monthly.consistency.level}">${esc(monthly.consistency.label)}</span>
                    </div>

                    <p class="chart-summary">${esc(monthly.consistency.detail)}</p>

                    <div class="saving-chart" role="img" aria-label="Grafik saving per bulan selama 6 bulan terakhir">
                        ${monthly.months.map((m) => {
                            const cls = !m.hasData ? 'is-empty' : (m.saving >= 0 ? 'is-save' : 'is-deficit');
                            const heightPct = m.hasData && monthly.maxAbs > 0
                                ? Math.max(12, Math.round((Math.abs(m.saving) / monthly.maxAbs) * 100))
                                : 0;
                            const tip = m.hasData
                                ? `${m.fullLabel}: ${m.saving >= 0 ? 'Saving' : 'Melebihi'} ${formatRupiah(Math.abs(m.saving))} (pengeluaran ${formatRupiah(m.spent)})`
                                : `${m.fullLabel}: Belum ada catatan`;
                            return `
                                <div class="chart-col ${cls} ${m.isCurrent ? 'is-current' : ''}" title="${esc(tip)}">
                                    <span class="chart-val">${m.hasData ? esc(formatCompactRupiah(m.saving)) : '—'}</span>
                                    <div class="chart-track">
                                        <span class="chart-bar" style="height: ${heightPct}%"></span>
                                    </div>
                                    <span class="chart-label">${esc(m.label)}</span>
                                </div>
                            `;
                        }).join('')}
                    </div>

                    <div class="chart-legend">
                        <span class="legend-item"><span class="legend-dot save"></span>Hemat (di bawah anggaran)</span>
                        <span class="legend-item"><span class="legend-dot deficit"></span>Melebihi anggaran</span>
                    </div>
                </section>
            </main>
        `;
    }

    function render() {
        const root = document.getElementById('app');
        if (state.booting) {
            root.innerHTML = '<main class="page-narrow auth-page"><section class="panel"><p class="muted" style="margin:0;text-align:center;">Memuat...</p></section></main>';
            return;
        }
        root.innerHTML = (state.user && !state.recoveryMode) ? renderHome() : renderAuth();
    }

    // Live Rupiah formatting
    document.addEventListener('input', (event) => {
        const input = event.target;
        if (!(input instanceof HTMLInputElement) || !('rupiah' in input.dataset)) return;
        const digits = input.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
        input.value = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    });

    // Click handlers
    document.addEventListener('click', async (event) => {
        const el = event.target instanceof Element ? event.target : null;
        if (!el) return;

        if (el.closest('[data-dismiss-toast]')) {
            state.toast = null;
            render();
            return;
        }

        const pwdToggle = el.closest('[data-toggle-password]');
        if (pwdToggle) {
            const target = document.getElementById(pwdToggle.dataset.togglePassword);
            if (target instanceof HTMLInputElement) {
                const show = target.type === 'password';
                target.type = show ? 'text' : 'password';
                pwdToggle.innerHTML = show ? ICONS.eyeOff : ICONS.eye;
                pwdToggle.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
                pwdToggle.setAttribute('aria-pressed', String(show));
            }
            return;
        }

        if (el.closest('[data-cancel-reset]')) {
            event.preventDefault();
            state.recoveryMode = false;
            state.authMode = 'login';
            state.errors = {};
            state.bannerError = null;
            if (window.location.hash || window.location.search) {
                window.history.replaceState({}, document.title, window.location.pathname);
            }
            await sb.auth.signOut();
            state.user = null;
            render();
            return;
        }

        const switchAuth = el.closest('[data-switch-auth]');
        if (switchAuth) {
            event.preventDefault();
            if (state.pendingEmail) return;
            state.authMode = switchAuth.dataset.switchAuth;
            state.errors = {};
            state.bannerError = null;
            state.toast = null;
            render();
            return;
        }

        if (el.closest('[data-check-verify]')) {
            if (state.busy) return;
            state.busy = true;
            state.bannerError = null;
            render();
            const { data } = await sb.auth.getSession();
            state.busy = false;
            if (data.session?.user?.email_confirmed_at) {
                state.user = data.session.user;
                savePendingVerify('');
                state.authMode = 'login';
                state.toast = 'Email berhasil diverifikasi!';
                await loadUserData();
            } else {
                state.bannerError = 'Email belum terverifikasi. Buka emailmu lalu klik link "Confirm email address" dulu.';
            }
            render();
            return;
        }

        if (el.closest('[data-resend-otp]')) {
            if (!state.pendingEmail || state.busy || state.resendCooldown > 0) return;
            state.busy = true;
            state.errors = {};
            state.bannerError = null;
            render();
            const { error } = await sb.auth.resend({
                type: 'signup',
                email: state.pendingEmail,
                options: {
                    emailRedirectTo: window.location.origin + window.location.pathname,
                },
            });
            state.busy = false;
            if (error) {
                state.bannerError = friendlyError(error);
            } else {
                state.toast = 'Email verifikasi baru sudah dikirim.';
                startResendCooldown(60);
            }
            render();
            return;
        }

        if (el.closest('[data-logout]')) {
            state.busy = true;
            render();
            await sb.auth.signOut();
            state.busy = false;
            state.user = null;
            state.budget = null;
            state.expenses = [];
            state.editingExpenseId = null;
            state.errors = {};
            state.toast = 'Kamu sudah keluar.';
            state.authMode = 'login';
            render();
            return;
        }

        if (el.closest('[data-go-today]')) {
            state.selectedDate = todayIso();
            state.errors = {};
            await loadUserData();
            render();
            return;
        }

        const step = el.closest('[data-day-step]');
        if (step) {
            event.preventDefault();
            const next = addDays(state.selectedDate, Number(step.dataset.dayStep));
            if (next <= todayIso()) {
                state.selectedDate = next;
                state.errors = {};
                await loadUserData();
                render();
            }
            return;
        }

        if (el.closest('[data-reset-override]')) {
            state.busy = true;
            render();
            const { error } = await sb
                .from('budgets')
                .update({ override_amount: null, override_date: null, updated_at: new Date().toISOString() })
                .eq('user_id', state.user.id);
            state.busy = false;
            if (error) {
                state.bannerError = friendlyError(error);
            } else {
                state.toast = 'Batas kembali ke standar.';
                state.settingsOpen = false;
                await loadUserData();
            }
            render();
            return;
        }

        const editBtn = el.closest('[data-edit-id]');
        if (editBtn) {
            state.editingExpenseId = editBtn.dataset.editId;
            state.errors = {};
            render();
            return;
        }

        if (el.closest('[data-cancel-edit]')) {
            state.editingExpenseId = null;
            state.errors = {};
            render();
            return;
        }

        const delBtn = el.closest('[data-delete-id]');
        if (delBtn) {
            if (!delBtn.classList.contains('is-armed')) {
                const original = delBtn.innerHTML;
                delBtn.classList.add('is-armed');
                delBtn.textContent = 'Hapus?';
                const disarm = () => {
                    delBtn.classList.remove('is-armed');
                    delBtn.innerHTML = original;
                };
                const timer = setTimeout(disarm, 4000);
                delBtn.addEventListener('blur', () => { clearTimeout(timer); disarm(); }, { once: true });
                return;
            }
            state.busy = true;
            render();
            const { error } = await sb
                .from('expenses')
                .delete()
                .eq('id', delBtn.dataset.deleteId)
                .eq('user_id', state.user.id);
            state.busy = false;
            if (error) {
                state.bannerError = friendlyError(error);
            } else {
                state.toast = 'Pengeluaran dihapus.';
                await loadUserData();
            }
            render();
        }
    });

    // Submit handlers
    document.addEventListener('submit', async (event) => {
        const form = event.target;
        if (!(form instanceof HTMLFormElement) || state.busy) return;
        event.preventDefault();

        const fd = new FormData(form);
        state.errors = {};
        state.bannerError = null;

        if (form.id === 'forgot-form') {
            const email = String(fd.get('email') || '').trim().toLowerCase();
            state.authDraft.email = email;
            if (!email || !email.includes('@')) {
                state.errors.email = 'Format email tidak valid.';
                render();
                return;
            }
            if (state.resendCooldown > 0) return;

            state.busy = true;
            render();
            const { error } = await sb.auth.resetPasswordForEmail(email, {
                redirectTo: window.location.origin + window.location.pathname,
            });
            state.busy = false;

            if (error) {
                state.errors.email = friendlyError(error);
            } else {
                state.toast = 'Link reset kata sandi sudah dikirim. Cek kotak masuk atau folder Spam.';
                startResendCooldown(60);
            }
            render();
            return;
        }

        if (form.id === 'reset-form') {
            const password = String(fd.get('password') || '');
            const confirm = String(fd.get('password_confirmation') || '');
            if (password.length < 6) state.errors.password = 'Kata sandi minimal 6 karakter.';
            if (password !== confirm) state.errors.password_confirmation = 'Konfirmasi kata sandi tidak cocok.';
            if (Object.keys(state.errors).length) { render(); return; }

            state.busy = true;
            render();
            const { error } = await sb.auth.updateUser({ password });

            if (error) {
                state.busy = false;
                state.bannerError = friendlyError(error);
                render();
                return;
            }

            await sb.auth.signOut();
            state.busy = false;
            state.recoveryMode = false;
            state.authMode = 'login';
            saveLoginLimit({ attempts: 0, lockedUntil: 0 });
            savePendingVerify('');
            state.user = null;
            state.budget = null;
            state.expenses = [];
            if (window.location.hash || window.location.search) {
                window.history.replaceState({}, document.title, window.location.pathname);
            }
            state.toast = 'Kata sandi berhasil diubah. Silakan masuk dengan kata sandi barumu.';
            render();
            return;
        }

        if (form.id === 'verify-form') {
            const token = String(fd.get('token') || '').replace(/\D/g, '');
            if (token.length < 6) {
                state.errors.token = 'Masukkan kode OTP 6 digit dari emailmu.';
                render();
                return;
            }

            state.busy = true;
            render();
            const { data, error } = await sb.auth.verifyOtp({
                email: state.pendingEmail,
                token,
                type: 'signup',
            });
            state.busy = false;

            if (error) {
                state.errors.token = friendlyError(error);
                render();
                return;
            }

            state.user = data.session?.user || data.user || null;
            state.pendingEmail = '';
            state.authMode = 'login';
            state.toast = 'Akun berhasil diverifikasi!';
            await loadUserData();
            render();
            return;
        }

        if (form.id === 'auth-form') {
            const email = String(fd.get('email') || '').trim().toLowerCase();
            const password = String(fd.get('password') || '');
            state.authDraft.email = email;

            if (state.authMode === 'register') {
                const name = String(fd.get('name') || '').trim();
                state.authDraft.name = name;
                const confirm = String(fd.get('password_confirmation') || '');
                if (!name) state.errors.name = 'Isi nama kamu.';
                if (!email || !email.includes('@')) state.errors.email = 'Format email tidak valid.';
                if (password.length < 6) state.errors.password = 'Kata sandi minimal 6 karakter.';
                if (password !== confirm) state.errors.password_confirmation = 'Konfirmasi kata sandi tidak cocok.';
                if (Object.keys(state.errors).length) { render(); return; }

                state.busy = true;
                render();
                const { data, error } = await sb.auth.signUp({
                    email,
                    password,
                    options: {
                        data: { name },
                        emailRedirectTo: window.location.origin + window.location.pathname,
                    },
                });
                state.busy = false;

                if (error) {
                    state.errors.email = friendlyError(error);
                    render();
                    return;
                }

                // Supabase returns an empty identities array when the email is already registered (with Confirm email ON).
                if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
                    state.errors.email = 'Akun sudah terdaftar. Silakan masuk.';
                    render();
                    return;
                }

                if (data.session) {
                    state.user = data.session.user;
                    savePendingVerify('');
                    await loadUserData();
                } else {
                    savePendingVerify(email);
                    state.authMode = 'verify';
                    state.toast = 'Link verifikasi sudah dikirim ke emailmu.';
                    startResendCooldown(60);
                }
                render();
                return;
            }

            const lockSec = loginLockRemainingSec();
            if (lockSec > 0) {
                ensureLockCountdown();
                render();
                return;
            }

            if (!email) state.errors.email = 'Isi alamat email.';
            if (!password) state.errors.password = 'Isi kata sandi.';
            if (Object.keys(state.errors).length) { render(); return; }

            state.busy = true;
            render();
            const { data, error } = await sb.auth.signInWithPassword({ email, password });
            state.busy = false;

            if (error) {
                if (/email not confirmed/i.test(String(error.message || ''))) {
                    savePendingVerify(email);
                    state.authMode = 'verify';
                    state.bannerError = 'Email belum diverifikasi. Klik link di emailmu atau kirim ulang email verifikasi.';
                } else {
                    const limit = loadLoginLimit();
                    const attempts = limit.attempts + 1;
                    if (attempts >= MAX_LOGIN_ATTEMPTS) {
                        saveLoginLimit({ attempts, lockedUntil: Date.now() + LOCKOUT_MS });
                        ensureLockCountdown();
                    } else {
                        saveLoginLimit({ attempts, lockedUntil: 0 });
                        const left = MAX_LOGIN_ATTEMPTS - attempts;
                        state.errors.email = left <= 2
                            ? `${friendlyError(error)} Sisa percobaan: ${left} kali.`
                            : friendlyError(error);
                    }
                }
                render();
                return;
            }

            saveLoginLimit({ attempts: 0, lockedUntil: 0 });
            savePendingVerify('');
            state.authDraft = { name: '', email: '' };
            state.user = data.user;
            state.toast = null;
            await loadUserData();
            render();
            return;
        }

        if (!state.user) return;

        if (form.id === 'budget-form') {
            const period = String(fd.get('period') || '');
            const amount = parseRupiah(fd.get('amount'));
            if (!PERIODS[period]) state.errors.budgetPeriod = 'Pilih periode anggaran.';
            if (amount === null || amount < 1) state.errors.budgetAmount = 'Anggaran harus lebih dari Rp 0.';
            if (Object.keys(state.errors).length) {
                state.settingsOpen = true;
                render();
                return;
            }

            state.busy = true;
            render();
            const { error } = await sb.from('budgets').upsert({
                user_id: state.user.id,
                amount,
                period,
                updated_at: new Date().toISOString(),
            }, { onConflict: 'user_id' });
            state.busy = false;

            if (error) {
                state.bannerError = friendlyError(error);
                state.settingsOpen = true;
            } else {
                state.settingsOpen = false;
                state.toast = 'Anggaran disimpan.';
                await loadUserData();
            }
            render();
            return;
        }

        if (form.id === 'override-form') {
            const amount = parseRupiah(fd.get('override_amount'));
            if (amount === null || amount < 0) {
                state.errors.overrideAmount = 'Isi batas untuk hari ini.';
                state.settingsOpen = true;
                render();
                return;
            }

            state.busy = true;
            render();
            const { error } = await sb
                .from('budgets')
                .update({
                    override_amount: amount,
                    override_date: state.selectedDate,
                    updated_at: new Date().toISOString(),
                })
                .eq('user_id', state.user.id);
            state.busy = false;

            if (error) {
                state.bannerError = friendlyError(error);
                state.settingsOpen = true;
            } else {
                state.settingsOpen = false;
                state.toast = 'Batas hari ini diubah.';
                await loadUserData();
            }
            render();
            return;
        }

        if (form.id === 'expense-form') {
            const amount = parseRupiah(fd.get('amount'));
            const name = String(fd.get('name') || '').trim();
            const category = String(fd.get('category') || '');
            const spentOn = String(fd.get('spent_on') || '');

            if (amount === null || amount < 1) state.errors.amount = 'Jumlah harus lebih dari Rp 0.';
            if (!name) state.errors.name = 'Isi nama produk.';
            if (!CATEGORIES.includes(category)) state.errors.category = 'Pilih satu kategori.';
            if (!/^\d{4}-\d{2}-\d{2}$/.test(spentOn)) state.errors.spentOn = 'Tanggal tidak valid.';
            else if (spentOn > todayIso()) state.errors.spentOn = 'Tanggal tidak boleh di masa depan.';
            if (Object.keys(state.errors).length) { render(); return; }

            state.busy = true;
            render();

            let error;
            if (state.editingExpenseId) {
                ({ error } = await sb
                    .from('expenses')
                    .update({
                        name,
                        category,
                        amount,
                        spent_on: spentOn,
                        updated_at: new Date().toISOString(),
                    })
                    .eq('id', state.editingExpenseId)
                    .eq('user_id', state.user.id));
            } else {
                ({ error } = await sb
                    .from('expenses')
                    .insert({
                        user_id: state.user.id,
                        name,
                        category,
                        amount,
                        spent_on: spentOn,
                    }));
            }

            state.busy = false;
            if (error) {
                state.bannerError = friendlyError(error);
            } else {
                state.toast = state.editingExpenseId ? 'Perubahan disimpan.' : 'Pengeluaran disimpan.';
                state.editingExpenseId = null;
                state.selectedDate = spentOn;
                await loadUserData();
            }
            render();
        }
    });

    async function boot() {
        render();

        // Register listener BEFORE getSession and defer async DB calls via setTimeout
        // to avoid Supabase JS v2's auth-lock deadlock inside onAuthStateChange.
        sb.auth.onAuthStateChange((event, session) => {
            if (event === 'PASSWORD_RECOVERY') {
                state.recoveryMode = true;
                state.authMode = 'reset';
                state.user = session?.user || state.user;
                state.booting = false;
                if (window.location.hash || window.location.search) {
                    window.history.replaceState({}, document.title, window.location.pathname);
                }
                render();
            } else if (event === 'SIGNED_OUT') {
                state.recoveryMode = false;
                state.user = null;
                state.budget = null;
                state.expenses = [];
                render();
            } else if (event === 'SIGNED_IN' && session?.user) {
                if (state.recoveryMode) return;
                const wasWaitingVerify = Boolean(state.pendingEmail);
                const wasLoggedOut = !state.user;
                state.user = session.user;
                if (wasLoggedOut || wasWaitingVerify) {
                    savePendingVerify('');
                    saveLoginLimit({ attempts: 0, lockedUntil: 0 });
                    state.authDraft = { name: '', email: '' };
                    state.authMode = 'login';
                    if (wasWaitingVerify) {
                        state.toast = 'Email berhasil diverifikasi!';
                    }
                    if (window.location.hash || window.location.search) {
                        window.history.replaceState({}, document.title, window.location.pathname);
                    }
                    setTimeout(async () => {
                        await loadUserData();
                        state.booting = false;
                        render();
                    }, 0);
                }
            } else if (event === 'TOKEN_REFRESHED' && session?.user) {
                state.user = session.user;
            }
        });

        if (window.location.hash.includes('type=recovery')) {
            state.recoveryMode = true;
            state.authMode = 'reset';
        }

        try {
            const { data, error } = await sb.auth.getSession();
            if (error) {
                state.bannerError = friendlyError(error);
            } else {
                state.user = data.session?.user || null;
                if (state.user && !state.recoveryMode) {
                    savePendingVerify('');
                    await loadUserData();
                } else if (!state.user && state.pendingEmail) {
                    state.authMode = 'verify';
                }
            }
            if (window.location.hash.includes('access_token=') || window.location.hash.includes('type=recovery')) {
                window.history.replaceState({}, document.title, window.location.pathname);
            }
        } catch (err) {
            state.bannerError = friendlyError(err);
        } finally {
            state.booting = false;
            render();
            ensureLockCountdown();
        }

        window.addEventListener('beforeunload', (event) => {
            if (!state.user && state.pendingEmail) {
                event.preventDefault();
                event.returnValue = '';
            }
        });

        window.addEventListener('focus', async () => {
            if (!state.user && state.pendingEmail) {
                try {
                    const { data: refreshed } = await sb.auth.getSession();
                    if (refreshed.session?.user?.email_confirmed_at) {
                        state.user = refreshed.session.user;
                        savePendingVerify('');
                        state.authMode = 'login';
                        state.toast = 'Email berhasil diverifikasi!';
                        await loadUserData();
                        render();
                    }
                } catch (_) {}
            }
        });
    }

    boot();
})();
