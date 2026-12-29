// Live thousands separators for Rupiah fields (server also strips non-digits).
document.addEventListener('input', (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !('rupiah' in input.dataset)) return;

    const digits = input.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    input.value = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
});

// Inline two-step delete: first press arms, second press confirms.
document.addEventListener('click', (event) => {
    const dismiss = event.target instanceof Element ? event.target.closest('[data-dismiss-toast]') : null;
    if (dismiss) {
        dismiss.closest('[data-toast]')?.remove();
        return;
    }

    const pwdToggle = event.target instanceof Element ? event.target.closest('[data-toggle-password]') : null;
    if (pwdToggle) {
        const target = document.getElementById(pwdToggle.dataset.togglePassword);
        if (target instanceof HTMLInputElement) {
            const show = target.type === 'password';
            target.type = show ? 'text' : 'password';
            pwdToggle.querySelector('[data-icon-show]')?.toggleAttribute('hidden', show);
            pwdToggle.querySelector('[data-icon-hide]')?.toggleAttribute('hidden', !show);
            pwdToggle.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
            pwdToggle.setAttribute('aria-pressed', String(show));
        }
        return;
    }

    const button = event.target instanceof Element ? event.target.closest('[data-confirm-delete]') : null;
    if (!button) return;

    if (button.classList.contains('is-armed')) return; // second press submits

    event.preventDefault();
    const original = button.innerHTML;
    button.classList.add('is-armed');
    button.textContent = 'Hapus?';

    const disarm = () => {
        button.classList.remove('is-armed');
        button.innerHTML = original;
    };
    const timer = setTimeout(disarm, 4000);
    button.addEventListener('blur', () => { clearTimeout(timer); disarm(); }, { once: true });
});

// Prevent double-submit and show loading state on form submission.
document.addEventListener('submit', (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.matches('[data-submit-lock]')) return;

    if (form.dataset.submitting === 'true') {
        event.preventDefault();
        return;
    }

    form.dataset.submitting = 'true';
    const button = form.querySelector('button[type="submit"]');
    if (button instanceof HTMLButtonElement) {
        button.disabled = true;
        button.setAttribute('aria-busy', 'true');
        const label = button.dataset.loadingLabel;
        if (label) {
            const span = button.querySelector('span');
            if (span) {
                span.textContent = label;
            } else {
                button.textContent = label;
            }
        }
    }
});
