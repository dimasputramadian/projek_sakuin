-- ============================================================================
-- Sakuin — Initial Database Schema, RLS, Triggers & Atomic RPCs
-- Timezone default: Asia/Jakarta
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  hide_balances boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  type text not null check (type in ('cash', 'bank', 'ewallet', 'savings')),
  initial_balance bigint not null default 0 check (initial_balance >= 0),
  current_balance bigint not null default 0,
  color text not null default '#9ACEC8',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 50),
  type text not null check (type in ('income', 'expense')),
  color text not null default '#9ACEC8',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, name, type)
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense', 'transfer')),
  amount bigint not null check (amount > 0),
  category_id uuid references public.categories(id) on delete set null,
  wallet_id uuid not null references public.wallets(id) on delete restrict,
  destination_wallet_id uuid references public.wallets(id) on delete restrict,
  transaction_date date not null default (timezone('Asia/Jakarta', now()))::date,
  note text check (note is null or char_length(note) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_transfer_wallets check (
    (type = 'transfer' and destination_wallet_id is not null and destination_wallet_id <> wallet_id and category_id is null)
    or
    (type in ('income', 'expense') and destination_wallet_id is null)
  )
);

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  target_amount bigint not null check (target_amount > 0),
  current_amount bigint not null default 0 check (current_amount >= 0),
  deadline date,
  is_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.savings_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.savings_goals(id) on delete cascade,
  wallet_id uuid references public.wallets(id) on delete set null,
  type text not null check (type in ('deposit', 'withdraw')),
  amount bigint not null check (amount > 0),
  contribution_date date not null default (timezone('Asia/Jakarta', now()))::date,
  note text check (note is null or char_length(note) <= 250),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. INDEXES
-- ----------------------------------------------------------------------------

create index if not exists idx_wallets_user_id on public.wallets(user_id);
create index if not exists idx_wallets_user_archived on public.wallets(user_id, is_archived);

create index if not exists idx_categories_user_type on public.categories(user_id, type);

create index if not exists idx_transactions_user_date on public.transactions(user_id, transaction_date desc);
create index if not exists idx_transactions_user_type_date on public.transactions(user_id, type, transaction_date desc);
create index if not exists idx_transactions_wallet_id on public.transactions(wallet_id);
create index if not exists idx_transactions_dest_wallet_id on public.transactions(destination_wallet_id);
create index if not exists idx_transactions_category_id on public.transactions(category_id);

create index if not exists idx_savings_goals_user_id on public.savings_goals(user_id);
create index if not exists idx_savings_contributions_goal_date on public.savings_contributions(goal_id, contribution_date desc);
create index if not exists idx_savings_contributions_user_date on public.savings_contributions(user_id, contribution_date desc);

-- ----------------------------------------------------------------------------
-- 3. UPDATED_AT TRIGGER
-- ----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_wallets_updated_at on public.wallets;
create trigger trg_wallets_updated_at
  before update on public.wallets
  for each row execute function public.set_updated_at();

drop trigger if exists trg_transactions_updated_at on public.transactions;
create trigger trg_transactions_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

drop trigger if exists trg_savings_goals_updated_at on public.savings_goals;
create trigger trg_savings_goals_updated_at
  before update on public.savings_goals
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.wallets enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.savings_goals enable row level security;
alter table public.savings_contributions enable row level security;

-- Profiles
create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- Wallets
create policy "Users can view own wallets"
  on public.wallets for select using (auth.uid() = user_id);
create policy "Users can insert own wallets"
  on public.wallets for insert with check (auth.uid() = user_id);
create policy "Users can update own wallets"
  on public.wallets for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own wallets"
  on public.wallets for delete using (auth.uid() = user_id);

-- Categories
create policy "Users can view own categories"
  on public.categories for select using (auth.uid() = user_id);
create policy "Users can insert own categories"
  on public.categories for insert with check (auth.uid() = user_id);
create policy "Users can update own categories"
  on public.categories for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own categories"
  on public.categories for delete using (auth.uid() = user_id);

-- Transactions
create policy "Users can view own transactions"
  on public.transactions for select using (auth.uid() = user_id);
create policy "Users can insert own transactions"
  on public.transactions for insert with check (auth.uid() = user_id);
create policy "Users can update own transactions"
  on public.transactions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own transactions"
  on public.transactions for delete using (auth.uid() = user_id);

-- Savings Goals
create policy "Users can view own savings goals"
  on public.savings_goals for select using (auth.uid() = user_id);
create policy "Users can insert own savings goals"
  on public.savings_goals for insert with check (auth.uid() = user_id);
create policy "Users can update own savings goals"
  on public.savings_goals for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own savings goals"
  on public.savings_goals for delete using (auth.uid() = user_id);

-- Savings Contributions
create policy "Users can view own savings contributions"
  on public.savings_contributions for select using (auth.uid() = user_id);
create policy "Users can insert own savings contributions"
  on public.savings_contributions for insert with check (auth.uid() = user_id);
create policy "Users can delete own savings contributions"
  on public.savings_contributions for delete using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 5. NEW USER BOOTSTRAP TRIGGER (Profile, Default Categories, Starter Wallet)
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
begin
  v_full_name := coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1));

  insert into public.profiles (id, full_name)
  values (new.id, v_full_name)
  on conflict (id) do nothing;

  -- Default expense categories
  insert into public.categories (user_id, name, type, color, is_default) values
    (new.id, 'Makan & Minum', 'expense', '#E99B35', true),
    (new.id, 'Transportasi', 'expense', '#9ACEC8', true),
    (new.id, 'Kos & Tagihan', 'expense', '#241A16', true),
    (new.id, 'Belanja', 'expense', '#D97B48', true),
    (new.id, 'Pendidikan', 'expense', '#5B9A94', true),
    (new.id, 'Hiburan', 'expense', '#C88463', true),
    (new.id, 'Kesehatan', 'expense', '#74B3AC', true),
    (new.id, 'Lainnya', 'expense', '#9A8A81', true)
  on conflict (user_id, name, type) do nothing;

  -- Default income categories
  insert into public.categories (user_id, name, type, color, is_default) values
    (new.id, 'Uang Saku', 'income', '#9ACEC8', true),
    (new.id, 'Gaji & Freelance', 'income', '#2A7B6F', true),
    (new.id, 'Beasiswa', 'income', '#E99B35', true),
    (new.id, 'Hadiah', 'income', '#D97B48', true),
    (new.id, 'Lainnya', 'income', '#6E5E56', true)
  on conflict (user_id, name, type) do nothing;

  -- Starter wallet
  insert into public.wallets (user_id, name, type, initial_balance, current_balance, color)
  values (new.id, 'Dompet Tunai', 'cash', 0, 0, '#9ACEC8');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 6. ATOMIC TRANSACTION & SAVINGS RPC FUNCTIONS
-- ----------------------------------------------------------------------------

-- Helper: apply or reverse a transaction effect on wallets
create or replace function public.apply_transaction_balance(
  p_user_id uuid,
  p_type text,
  p_amount bigint,
  p_wallet_id uuid,
  p_destination_wallet_id uuid,
  p_multiplier int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_type = 'income' then
    update public.wallets
      set current_balance = current_balance + (p_amount * p_multiplier)
      where id = p_wallet_id and user_id = p_user_id;
    if not found then
      raise exception 'Dompet tidak ditemukan atau bukan milik pengguna.';
    end if;

  elsif p_type = 'expense' then
    update public.wallets
      set current_balance = current_balance - (p_amount * p_multiplier)
      where id = p_wallet_id and user_id = p_user_id;
    if not found then
      raise exception 'Dompet tidak ditemukan atau bukan milik pengguna.';
    end if;

  elsif p_type = 'transfer' then
    if p_destination_wallet_id is null or p_destination_wallet_id = p_wallet_id then
      raise exception 'Dompet tujuan transfer tidak valid.';
    end if;

    update public.wallets
      set current_balance = current_balance - (p_amount * p_multiplier)
      where id = p_wallet_id and user_id = p_user_id;
    if not found then
      raise exception 'Dompet asal tidak ditemukan.';
    end if;

    update public.wallets
      set current_balance = current_balance + (p_amount * p_multiplier)
      where id = p_destination_wallet_id and user_id = p_user_id;
    if not found then
      raise exception 'Dompet tujuan tidak ditemukan.';
    end if;
  else
    raise exception 'Jenis transaksi tidak valid.';
  end if;
end;
$$;

-- Create transaction atomically
create or replace function public.create_transaction_atomic(
  p_type text,
  p_amount bigint,
  p_category_id uuid,
  p_wallet_id uuid,
  p_destination_wallet_id uuid,
  p_transaction_date date,
  p_note text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_tx_id uuid;
  v_cat_id uuid;
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Nominal transaksi harus lebih dari 0.';
  end if;

  v_cat_id := case when p_type = 'transfer' then null else p_category_id end;

  if v_cat_id is not null then
    if not exists (
      select 1 from public.categories
      where id = v_cat_id and user_id = v_user_id and type = p_type
    ) then
      raise exception 'Kategori tidak valid untuk jenis transaksi ini.';
    end if;
  end if;

  insert into public.transactions (
    user_id, type, amount, category_id, wallet_id, destination_wallet_id, transaction_date, note
  ) values (
    v_user_id, p_type, p_amount, v_cat_id, p_wallet_id,
    case when p_type = 'transfer' then p_destination_wallet_id else null end,
    p_transaction_date, nullif(trim(coalesce(p_note, '')), '')
  )
  returning id into v_tx_id;

  perform public.apply_transaction_balance(
    v_user_id, p_type, p_amount, p_wallet_id,
    case when p_type = 'transfer' then p_destination_wallet_id else null end,
    1
  );

  return v_tx_id;
end;
$$;

-- Update transaction atomically
create or replace function public.update_transaction_atomic(
  p_tx_id uuid,
  p_type text,
  p_amount bigint,
  p_category_id uuid,
  p_wallet_id uuid,
  p_destination_wallet_id uuid,
  p_transaction_date date,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_old public.transactions%rowtype;
  v_cat_id uuid;
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Nominal transaksi harus lebih dari 0.';
  end if;

  select * into v_old
  from public.transactions
  where id = p_tx_id and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Transaksi tidak ditemukan.';
  end if;

  -- Reverse old balance effect
  perform public.apply_transaction_balance(
    v_user_id, v_old.type, v_old.amount, v_old.wallet_id, v_old.destination_wallet_id, -1
  );

  v_cat_id := case when p_type = 'transfer' then null else p_category_id end;

  if v_cat_id is not null then
    if not exists (
      select 1 from public.categories
      where id = v_cat_id and user_id = v_user_id and type = p_type
    ) then
      raise exception 'Kategori tidak valid untuk jenis transaksi ini.';
    end if;
  end if;

  update public.transactions
  set
    type = p_type,
    amount = p_amount,
    category_id = v_cat_id,
    wallet_id = p_wallet_id,
    destination_wallet_id = case when p_type = 'transfer' then p_destination_wallet_id else null end,
    transaction_date = p_transaction_date,
    note = nullif(trim(coalesce(p_note, '')), '')
  where id = p_tx_id and user_id = v_user_id;

  -- Apply new balance effect
  perform public.apply_transaction_balance(
    v_user_id, p_type, p_amount, p_wallet_id,
    case when p_type = 'transfer' then p_destination_wallet_id else null end,
    1
  );
end;
$$;

-- Delete transaction atomically
create or replace function public.delete_transaction_atomic(
  p_tx_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_old public.transactions%rowtype;
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  select * into v_old
  from public.transactions
  where id = p_tx_id and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Transaksi tidak ditemukan.';
  end if;

  perform public.apply_transaction_balance(
    v_user_id, v_old.type, v_old.amount, v_old.wallet_id, v_old.destination_wallet_id, -1
  );

  delete from public.transactions
  where id = p_tx_id and user_id = v_user_id;
end;
$$;

-- Atomic savings goal deposit / withdraw (earmark allocation — no double counting)
create or replace function public.contribute_savings_atomic(
  p_goal_id uuid,
  p_type text,
  p_amount bigint,
  p_wallet_id uuid,
  p_contribution_date date,
  p_note text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_goal public.savings_goals%rowtype;
  v_new_amount bigint;
  v_contrib_id uuid;
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Nominal harus lebih dari 0.';
  end if;

  if p_type not in ('deposit', 'withdraw') then
    raise exception 'Jenis kontribusi tabungan tidak valid.';
  end if;

  select * into v_goal
  from public.savings_goals
  where id = p_goal_id and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Target tabungan tidak ditemukan.';
  end if;

  if p_type = 'deposit' then
    v_new_amount := v_goal.current_amount + p_amount;
  else
    if v_goal.current_amount < p_amount then
      raise exception 'Saldo target tabungan tidak mencukupi untuk ditarik.';
    end if;
    v_new_amount := v_goal.current_amount - p_amount;
  end if;

  update public.savings_goals
  set
    current_amount = v_new_amount,
    is_completed = (v_new_amount >= target_amount)
  where id = p_goal_id and user_id = v_user_id;

  insert into public.savings_contributions (
    user_id, goal_id, wallet_id, type, amount, contribution_date, note
  ) values (
    v_user_id, p_goal_id, p_wallet_id, p_type, p_amount, p_contribution_date,
    nullif(trim(coalesce(p_note, '')), '')
  )
  returning id into v_contrib_id;

  return v_contrib_id;
end;
$$;
