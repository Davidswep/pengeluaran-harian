-- Jalankan sekali di Supabase Dashboard -> SQL Editor -> New Query -> Run

create table if not exists public.budgets (
    id bigint generated always as identity primary key,
    user_id uuid not null unique references auth.users(id) on delete cascade,
    amount bigint not null check (amount > 0),
    period text not null check (period in ('daily', 'weekly', 'monthly')),
    override_date date,
    override_amount bigint check (override_amount is null or override_amount >= 0),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.expenses (
    id bigint generated always as identity primary key,
    user_id uuid not null references auth.users(id) on delete cascade,
    name text not null check (char_length(name) between 1 and 100),
    category text not null check (category in ('Makan', 'Transport', 'Belanja', 'Tagihan', 'Hiburan', 'Kesehatan', 'Lainnya')),
    amount bigint not null check (amount > 0),
    spent_on date not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists expenses_user_spent_on_idx
    on public.expenses (user_id, spent_on);

-- Hak akses Data API hanya untuk user yang sudah login (authenticated)
revoke all on public.budgets, public.expenses from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.budgets, public.expenses to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Aktifkan Row Level Security (isolasi data ketat per user)
alter table public.budgets enable row level security;
alter table public.expenses enable row level security;

-- Policies untuk budgets
create policy "Users can view own budget"
    on public.budgets for select
    to authenticated
    using ((select auth.uid()) = user_id);

create policy "Users can insert own budget"
    on public.budgets for insert
    to authenticated
    with check ((select auth.uid()) = user_id);

create policy "Users can update own budget"
    on public.budgets for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

create policy "Users can delete own budget"
    on public.budgets for delete
    to authenticated
    using ((select auth.uid()) = user_id);

-- Policies untuk expenses
create policy "Users can view own expenses"
    on public.expenses for select
    to authenticated
    using ((select auth.uid()) = user_id);

create policy "Users can insert own expenses"
    on public.expenses for insert
    to authenticated
    with check ((select auth.uid()) = user_id);

create policy "Users can update own expenses"
    on public.expenses for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

create policy "Users can delete own expenses"
    on public.expenses for delete
    to authenticated
    using ((select auth.uid()) = user_id);
