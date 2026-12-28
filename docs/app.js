(() => {
    const STORAGE_KEY = 'pengeluaran_harian_v1';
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
    };

    const state = {
        db: loadDb(),
        authMode: 'login', // 'login' | 'register'
        selectedDate: todayIso(),
        editingExpenseId: null,
        toast: null,
        errors: {},
        settingsOpen: false,
    };

    function loadDb() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    return {
                        users: Array.isArray(parsed.users) ? parsed.users : [],
                        currentUserId: parsed.currentUserId || null,
                    };
                }
            }
        } catch (_) {}
        return { users: [], currentUserId: null };
    }

    function saveDb() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.db));
    }

    function currentUser() {
        return state.db.users.find((u) => u.id === state.db.currentUserId) || null;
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
        return Math.abs(Math.trunc(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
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
        const a = parseIso(startIso);
        const b = parseIso(endIso);
        return Math.round((b - a) / 86400000);
    }

    function formatIndonesianDate(iso, withYear = true) {
        const d = parseIso(iso);
        return new Intl.DateTimeFormat('id-ID', withYear
            ? { day: 'numeric', month: 'long', year: 'numeric' }
            : { day: 'numeric', month: 'long' }
        ).format(d);
    }

    function dayLabel(iso) {
        if (iso === todayIso()) return 'Hari ini';
        const d = parseIso(iso);
        const raw = new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(d);
        return raw.charAt(0).toUpperCase() + raw.slice(1);
    }

    async function hashPassword(password) {
        if (window.crypto && window.crypto.subtle) {
            const data = new TextEncoder().encode(password);
            const buf = await crypto.subtle.digest('SHA-256', data);
            return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
        }
        return btoa(unescape(encodeURIComponent(password)));
    }

    function summarize(user, dateIso) {
        const budget = user.budget;
        const d = parseIso(dateIso);
        let startIso, endIso;

        if (budget.period === 'daily') {
            startIso = dateIso;
            endIso = dateIso;
        } else if (budget.period === 'weekly') {
            const dow = (d.getDay() + 6) % 7; // Monday = 0
            startIso = addDays(dateIso, -dow);
            endIso = addDays(startIso, 6);
        } else {
            startIso = toIso(new Date(d.getFullYear(), d.getMonth(), 1));
            endIso = toIso(new Date(d.getFullYear(), d.getMonth() + 1, 0));
        }

        const days = diffDays(startIso, endIso) + 1;
        const daysLeft = diffDays(dateIso, endIso) + 1;
        const defaultAllowance = Math.floor(budget.amount / days);
        const overridden = budget.overrideAmount !== null && budget.overrideAmount !== undefined && budget.overrideDate === dateIso;
        const allowance = overridden ? budget.overrideAmount : defaultAllowance;

        const dayExpenses = user.expenses.filter((e) => e.spentOn === dateIso);
        const spentDay = dayExpenses.reduce((sum, e) => sum + e.amount, 0);
        const spentPeriod = user.expenses
            .filter((e) => e.spentOn >= startIso && e.spentOn <= endIso)
            .reduce((sum, e) => sum + e.amount, 0);
        const remaining = budget.amount - spentPeriod;

        const ratio = allowance > 0 ? spentDay / allowance : (spentDay > 0 ? Infinity : 0);
        const status = ratio > 1 ? 'over' : (ratio >= WARN_AT ? 'warn' : 'ok');

        let advice = null;
        if (status === 'warn') {
            advice = `Hampir mencapai batas. Sisa batas hari ini ${formatRupiah(allowance - spentDay)}.`;
        } else if (status === 'over') {
            const parts = [`Pengeluaran ${formatRupiah(spentDay - allowance)} di atas batas.`];
            const byCat = {};
            for (const e of dayExpenses) {
                byCat[e.category] = (byCat[e.category] || 0) + e.amount;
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
            dayExpenses: [...dayExpenses].sort((a, b) => b.createdAt - a.createdAt),
        };
    }

    function renderToast() {
        if (!state.toast) return '';
        return `
            <div class="toast" role="status" data-toast>
                <span>${esc(state.toast)}</span>
                <button type="button" class="toast-close" data-dismiss-toast aria-label="Tutup notifikasi">${ICONS.close}</button>
            </div>
        `;
    }

    function renderAuth() {
        const isRegister = state.authMode === 'register';
        const err = state.errors;
        return `
            <main class="page-narrow auth-page">
                <div class="auth-head">
                    <h1 class="auth-brand">Pengeluaran Harian</h1>
                    <p class="auth-sub">${isRegister
                        ? 'Buat akun pribadi untuk menyimpan anggaran dan catatan pengeluaranmu di perangkat ini.'
                        : 'Catat pengeluaran harianmu, atur batas anggaran, dan pantau sisa uangmu.'
                    }</p>
                </div>

                ${renderToast()}

                <section class="panel" aria-labelledby="auth-title">
                    <h2 class="panel-title" id="auth-title">${isRegister ? 'Daftar akun baru' : 'Masuk ke akunmu'}</h2>

                    <form id="auth-form" class="stack" novalidate>
                        ${isRegister ? `
                            <div class="field">
                                <label for="name">Nama</label>
                                <input id="name" name="name" type="text" autocomplete="name" maxlength="80" autofocus required
                                       placeholder="Nama panggilanmu" class="${err.name ? 'is-invalid' : ''}">
                                ${err.name ? `<p class="error">${esc(err.name)}</p>` : ''}
                            </div>
                        ` : ''}

                        <div class="field">
                            <label for="email">Email</label>
                            <input id="email" name="email" type="email" autocomplete="email" ${isRegister ? '' : 'autofocus'} required
                                   placeholder="nama@email.com" class="${err.email ? 'is-invalid' : ''}">
                            ${err.email ? `<p class="error">${esc(err.email)}</p>` : ''}
                        </div>

                        <div class="field">
                            <label for="password">Kata sandi</label>
                            <input id="password" name="password" type="password" autocomplete="${isRegister ? 'new-password' : 'current-password'}" required
                                   placeholder="${isRegister ? 'Minimal 6 karakter' : 'Masukkan kata sandi'}" class="${err.password ? 'is-invalid' : ''}">
                            ${err.password ? `<p class="error">${esc(err.password)}</p>` : ''}
                        </div>

                        ${isRegister ? `
                            <div class="field">
                                <label for="password_confirmation">Ulangi kata sandi</label>
                                <input id="password_confirmation" name="password_confirmation" type="password" autocomplete="new-password" required
                                       placeholder="Ketik ulang kata sandi" class="${err.password_confirmation ? 'is-invalid' : ''}">
                                ${err.password_confirmation ? `<p class="error">${esc(err.password_confirmation)}</p>` : ''}
                            </div>
                        ` : ''}

                        <button type="submit" class="btn btn-primary"><span>${isRegister ? 'Daftar' : 'Masuk'}</span></button>
                    </form>

                    <p class="auth-switch">
                        ${isRegister
                            ? 'Sudah punya akun? <a href="#login" data-switch-auth="login">Masuk di sini</a>'
                            : 'Belum punya akun? <a href="#register" data-switch-auth="register">Daftar sekarang</a>'
                        }
                    </p>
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

                <button type="submit" class="btn btn-primary"><span>${budget ? 'Simpan anggaran' : 'Mulai'}</span></button>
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
                           value="${expense ? expense.spentOn : state.selectedDate}" class="${err.spentOn ? 'is-invalid' : ''}" required>
                    ${err.spentOn ? `<p class="error">${esc(err.spentOn)}</p>` : ''}
                </div>

                <button type="submit" class="btn btn-primary">${ICONS.plus} <span>${isEdit ? 'Simpan perubahan' : 'Simpan'}</span></button>
                ${isEdit ? '<button type="button" class="btn btn-ghost" data-cancel-edit>Batal</button>' : ''}
            </form>
        `;
    }

    function renderHome(user) {
        const isToday = state.selectedDate === todayIso();
        const label = dayLabel(state.selectedDate);
        const budget = user.budget;

        const editing = state.editingExpenseId
            ? user.expenses.find((e) => e.id === state.editingExpenseId) || null
            : null;

        if (editing) {
            return `
                <main class="page-narrow">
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
                        <span class="user-name">${esc(user.name)}</span>
                        <button type="button" class="logout-btn" data-logout>Keluar</button>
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
                ${renderToast()}
                <main class="page-narrow">
                    <section class="panel">
                        <h2 class="panel-title">Atur anggaran dulu</h2>
                        <p class="muted intro-copy">Isi berapa anggaranmu dan untuk periode apa. Dari situ kami hitung batas pengeluaran harianmu.</p>
                        ${renderBudgetForm(null)}
                    </section>
                </main>
            `;
        }

        const summary = summarize(user, state.selectedDate);
        const pct = Math.min(100, Math.round(summary.ratio * 100));
        const err = state.errors;

        return `
            ${header}
            ${renderToast()}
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
                            <dd>${formatRupiah(budget.amount)}</dd>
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
                                <button type="submit" class="btn btn-secondary"><span>Ubah hanya hari ini</span></button>
                            </form>

                            ${summary.overridden ? `
                                <button type="button" class="btn btn-ghost" data-reset-override>Kembalikan ke batas standar</button>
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
                                    <p class="row-amount">${formatRupiah(e.amount)}</p>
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
            </main>
        `;
    }

    function render() {
        const root = document.getElementById('app');
        const user = currentUser();
        root.innerHTML = user ? renderHome(user) : renderAuth();
    }

    // Live Rupiah formatting
    document.addEventListener('input', (event) => {
        const input = event.target;
        if (!(input instanceof HTMLInputElement) || !('rupiah' in input.dataset)) return;
        const digits = input.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
        input.value = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    });

    // Click handlers
    document.addEventListener('click', (event) => {
        const el = event.target instanceof Element ? event.target : null;
        if (!el) return;

        if (el.closest('[data-dismiss-toast]')) {
            state.toast = null;
            render();
            return;
        }

        const switchAuth = el.closest('[data-switch-auth]');
        if (switchAuth) {
            event.preventDefault();
            state.authMode = switchAuth.dataset.switchAuth;
            state.errors = {};
            state.toast = null;
            render();
            return;
        }

        if (el.closest('[data-logout]')) {
            state.db.currentUserId = null;
            saveDb();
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
                render();
            }
            return;
        }

        if (el.closest('[data-reset-override]')) {
            const user = currentUser();
            if (user && user.budget) {
                user.budget.overrideAmount = null;
                user.budget.overrideDate = null;
                saveDb();
                state.toast = 'Batas kembali ke standar.';
                state.settingsOpen = false;
                render();
            }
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
            const user = currentUser();
            if (user) {
                user.expenses = user.expenses.filter((e) => e.id !== delBtn.dataset.deleteId);
                saveDb();
                state.toast = 'Pengeluaran dihapus.';
                render();
            }
        }
    });

    // Submit handlers
    document.addEventListener('submit', async (event) => {
        const form = event.target;
        if (!(form instanceof HTMLFormElement)) return;
        event.preventDefault();

        const fd = new FormData(form);
        state.errors = {};

        if (form.id === 'auth-form') {
            const email = String(fd.get('email') || '').trim().toLowerCase();
            const password = String(fd.get('password') || '');

            if (state.authMode === 'register') {
                const name = String(fd.get('name') || '').trim();
                const confirm = String(fd.get('password_confirmation') || '');
                if (!name) state.errors.name = 'Isi nama kamu.';
                if (!email || !email.includes('@')) state.errors.email = 'Format email tidak valid.';
                else if (state.db.users.some((u) => u.email === email)) state.errors.email = 'Email ini sudah terdaftar.';
                if (password.length < 6) state.errors.password = 'Kata sandi minimal 6 karakter.';
                if (password !== confirm) state.errors.password_confirmation = 'Konfirmasi kata sandi tidak cocok.';

                if (Object.keys(state.errors).length) { render(); return; }

                const user = {
                    id: 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                    name,
                    email,
                    passwordHash: await hashPassword(password),
                    budget: null,
                    expenses: [],
                };
                state.db.users.push(user);
                state.db.currentUserId = user.id;
                saveDb();
                state.toast = null;
                render();
                return;
            }

            if (!email) state.errors.email = 'Isi alamat email.';
            if (!password) state.errors.password = 'Isi kata sandi.';
            if (Object.keys(state.errors).length) { render(); return; }

            const hash = await hashPassword(password);
            const user = state.db.users.find((u) => u.email === email && u.passwordHash === hash);
            if (!user) {
                state.errors.email = 'Email atau kata sandi salah.';
                render();
                return;
            }
            state.db.currentUserId = user.id;
            saveDb();
            state.toast = null;
            render();
            return;
        }

        const user = currentUser();
        if (!user) return;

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
            user.budget = {
                amount,
                period,
                overrideDate: user.budget?.overrideDate || null,
                overrideAmount: user.budget?.overrideAmount ?? null,
            };
            saveDb();
            state.settingsOpen = false;
            state.toast = 'Anggaran disimpan.';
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
            user.budget.overrideAmount = amount;
            user.budget.overrideDate = state.selectedDate;
            saveDb();
            state.settingsOpen = false;
            state.toast = 'Batas hari ini diubah.';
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

            if (state.editingExpenseId) {
                const target = user.expenses.find((e) => e.id === state.editingExpenseId);
                if (target) {
                    target.amount = amount;
                    target.name = name;
                    target.category = category;
                    target.spentOn = spentOn;
                }
                state.editingExpenseId = null;
                state.selectedDate = spentOn;
                state.toast = 'Perubahan disimpan.';
            } else {
                user.expenses.push({
                    id: 'e_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                    amount,
                    name,
                    category,
                    spentOn,
                    createdAt: Date.now(),
                });
                state.selectedDate = spentOn;
                state.toast = 'Pengeluaran disimpan.';
            }
            saveDb();
            render();
        }
    });

    render();
})();
