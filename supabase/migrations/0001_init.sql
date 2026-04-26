-- Ledger schema: profiles, sheets, categories, transactions
-- All tables RLS-protected: each user only sees rows where user_id = auth.uid()

create extension if not exists "pgcrypto";

-- ============ profiles ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  currency text not null default 'USD',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles for select using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles for insert with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid());

-- ============ categories ============
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  icon text not null default 'Tag',
  color text not null default '#10b981',
  kind text not null default 'expense' check (kind in ('expense','income','both')),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

alter table public.categories enable row level security;

create policy "categories_select_own" on public.categories for select using (user_id = auth.uid());
create policy "categories_insert_own" on public.categories for insert with check (user_id = auth.uid());
create policy "categories_update_own" on public.categories for update using (user_id = auth.uid());
create policy "categories_delete_own" on public.categories for delete using (user_id = auth.uid());

create index categories_user_idx on public.categories (user_id, sort_order);

-- ============ sheets ============
create table public.sheets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null default '#10b981',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.sheets enable row level security;

create policy "sheets_select_own" on public.sheets for select using (user_id = auth.uid());
create policy "sheets_insert_own" on public.sheets for insert with check (user_id = auth.uid());
create policy "sheets_update_own" on public.sheets for update using (user_id = auth.uid());
create policy "sheets_delete_own" on public.sheets for delete using (user_id = auth.uid());

create index sheets_user_idx on public.sheets (user_id, created_at desc);

-- ============ transactions ============
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sheet_id uuid not null references public.sheets(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  kind text not null check (kind in ('expense','income')),
  amount_cents bigint not null check (amount_cents > 0),
  note text,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.transactions enable row level security;

create policy "transactions_select_own" on public.transactions for select using (user_id = auth.uid());
create policy "transactions_insert_own" on public.transactions for insert with check (user_id = auth.uid());
create policy "transactions_update_own" on public.transactions for update using (user_id = auth.uid());
create policy "transactions_delete_own" on public.transactions for delete using (user_id = auth.uid());

create index transactions_sheet_idx on public.transactions (user_id, sheet_id, occurred_at desc);
create index transactions_category_idx on public.transactions (user_id, category_id, occurred_at desc);

-- ============ updated_at trigger ============
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger sheets_touch before update on public.sheets
for each row execute function public.touch_updated_at();

create trigger transactions_touch before update on public.transactions
for each row execute function public.touch_updated_at();

-- ============ on signup: create profile + seed categories ============
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
    on conflict (id) do nothing;

  insert into public.categories (user_id, name, icon, color, kind, sort_order) values
    (new.id, 'Housing',       'Home',            '#6366f1', 'expense', 1),
    (new.id, 'Groceries',     'ShoppingBag',     '#10b981', 'expense', 2),
    (new.id, 'Transport',     'Car',             '#3b82f6', 'expense', 3),
    (new.id, 'Dining',        'UtensilsCrossed', '#f43f5e', 'expense', 4),
    (new.id, 'Subscriptions', 'Smartphone',      '#a855f7', 'expense', 5),
    (new.id, 'Coffee',        'Coffee',          '#f59e0b', 'expense', 6),
    (new.id, 'Entertainment', 'Music',           '#ec4899', 'expense', 7),
    (new.id, 'Other',         'MoreHorizontal',  '#94a3b8', 'expense', 8),
    (new.id, 'Salary',        'Briefcase',       '#22c55e', 'income',  9),
    (new.id, 'Other Income',  'Plus',            '#14b8a6', 'income', 10)
  on conflict (user_id, name) do nothing;

  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
