# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

An individual person tracking their own daily spending. They log expenses throughout the day, often on a phone, and later check where their money went.

## Product Purpose

Pengeluaran Harian ("daily expenses") lets a person record expenses in seconds and understand them through simple daily and monthly summaries grouped by category. Success means entry is fast enough to happen at the moment of spending, and the summaries answer "where did my money go?" at a glance.

## Positioning

Very fast daily expense entry, in Indonesian and Rupiah by default, with minimal setup. It favors quick logging and clear summaries over budgeting complexity.

## Operating Context

Used on mobile and desktop browsers, in short sessions: quick entry during the day, and review at the end of the day or month. Single user, personal finance.

## Capabilities and Constraints

- Core: add expense (amount, category, date, note), list by day, daily and monthly totals, category breakdown.
- Language: Indonesian. Currency: IDR (Rp), no decimals in practice.
- Stack: existing Laravel 13 app (PHP ^8.3), Blade views, Vite, Pest tests. Currently a fresh skeleton with only the default welcome view.
- Budget (confirmed): on first use the app asks for a budget amount and its period: daily, weekly, or monthly (user's choice). The app derives a recommended daily allowance, consistent by default (budget divided by days in the period). The user can edit the budget or allowance at any time, for example when income is delayed. When spending goes over the allowance or budget, the app gives saving advice.
- Detailed entry (confirmed): each expense records the product name and its category, plus amount and date.
- Authentication & multi-user (confirmed): email + password registration and login so the app can be accessed publicly, with each user's budget and expenses isolated.
- Undecided: export, recurring expenses, exact advice rules.

## Evidence on Hand

No real content, data, or brand assets yet. Do not fabricate testimonials or usage claims.

## Product Principles

- Entry speed comes first: logging an expense should take seconds.
- Indonesian-first copy and Rupiah formatting throughout.
- Summaries answer one question: where did my money go?
- Mobile-friendly by default.
- Budget guidance is the differentiator: budget in (daily, weekly or monthly), daily allowance and saving advice out.
- Keep scope small; add reports and export only when confirmed.

## Brand Commitments

Binding visual constraint from the user: the theme is glassmorphism.
