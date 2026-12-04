-- ============================================================================
-- Sakuin V1.3 — Smart Budgeting
-- Migration baru. Tidak mengubah 0001_init.sql, 0002_admin_roles.sql, maupun
-- 0003_feedback_analytics.sql.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABEL BUDGETS
-- ----------------------------------------------------------------------------
-- Anggaran disimpan per kategori pengeluaran dan per bulan. month_start selalu
-- dinormalisasi ke tanggal 1 agar satu kategori hanya memiliki satu anggaran
-- pada bulan yang sama. Nominal memakai bigint (Rupiah tanpa floating point).

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  month_start date not null,
  limit_amount bigint not null check (limit_amount > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_budgets_month_start
    check (extract(day from month_start) = 1),
  constraint uq_budgets_user_category_month
    unique (user_id, category_id, month_start)
);

comment on table public.budgets is
  'Anggaran bulanan per kategori pengeluaran. Owner-only; tidak ada policy admin. Penggunaan dihitung dari transaksi expense, bukan disimpan sebagai saldo mutable.';

create index if not exists idx_budgets_user_month
  on public.budgets(user_id, month_start);
create index if not exists idx_budgets_category
  on public.budgets(category_id);

-- ----------------------------------------------------------------------------
-- 2. VALIDASI KEPEMILIKAN & JENIS KATEGORI
-- ----------------------------------------------------------------------------
-- FK category_id menjamin kategori ada. Trigger berikut menjamin kategori
-- benar-benar milik user yang sama dan bertipe expense. Ini melindungi dari
-- request langsung ke REST/RPC yang mencoba memakai kategori income atau
-- kategori milik pengguna lain.

create or replace function public.validate_budget_category()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and new.user_id <> auth.uid() then
    raise exception 'Anggaran hanya boleh dibuat untuk akun sendiri.'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.categories c
    where c.id = new.category_id
      and c.user_id = new.user_id
      and c.type = 'expense'
  ) then
    raise exception 'Kategori anggaran harus kategori pengeluaran milik pengguna.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

revoke all on function public.validate_budget_category() from public;

drop trigger if exists trg_budgets_validate_category on public.budgets;
create trigger trg_budgets_validate_category
  before insert or update on public.budgets
  for each row execute function public.validate_budget_category();

-- ----------------------------------------------------------------------------
-- 3. UPDATED_AT TRIGGER
-- ----------------------------------------------------------------------------

drop trigger if exists trg_budgets_updated_at on public.budgets;
create trigger trg_budgets_updated_at
  before update on public.budgets
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (OWNER-ONLY)
-- ----------------------------------------------------------------------------
-- Tidak ada policy untuk admin. Admin hanya dapat melihat identitas dasar
-- pengguna lewat RPC admin; anggaran pribadi tetap tertutup oleh RLS.

alter table public.budgets enable row level security;

drop policy if exists "Users can view own budgets" on public.budgets;
create policy "Users can view own budgets"
  on public.budgets for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own budgets" on public.budgets;
create policy "Users can insert own budgets"
  on public.budgets for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own budgets" on public.budgets;
create policy "Users can update own budgets"
  on public.budgets for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own budgets" on public.budgets;
create policy "Users can delete own budgets"
  on public.budgets for delete
  to authenticated
  using (auth.uid() = user_id);

-- Tamu tidak boleh menyentuh tabel ini sama sekali.
revoke all on table public.budgets from anon;

-- ----------------------------------------------------------------------------
-- 5. ANALYTICS: IZINKAN PATH /anggaran
-- ----------------------------------------------------------------------------
-- Fungsi track_page_view dari V1.2 hanya mengizinkan path yang masuk whitelist.
-- Definisi dipertahankan identik, kecuali tambahan '/anggaran'. Tidak ada
-- perubahan pada tabel analytics maupun aturan privasi lainnya.

create or replace function public.track_page_view(
  p_path text,
  p_visitor_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_path text := btrim(coalesce(p_path, ''));
  v_identity text;
  v_recent_count int;
begin
  -- Whitelist rute publik/member. Area admin, autentikasi, API, dan path
  -- dinamis tidak pernah masuk tabel analytics.
  if v_path not in (
    '/',
    '/offline',
    '/dashboard',
    '/transaksi',
    '/dompet',
    '/tabungan',
    '/anggaran',
    '/laporan',
    '/pengaturan',
    '/masukan'
  ) then
    return false;
  end if;

  if position('?' in v_path) > 0 or position('#' in v_path) > 0 then
    return false;
  end if;

  if v_user_id is null and p_visitor_id is null then
    return false;
  end if;

  v_identity := coalesce(v_user_id::text, 'guest:' || p_visitor_id::text);

  -- Serialisasi per identitas: request bersamaan dari UUID/user yang sama tidak
  -- dapat sama-sama lolos deduplikasi sebelum salah satunya melakukan insert.
  perform pg_advisory_xact_lock(hashtextextended(v_identity, 0));

  -- Deduplikasi server: maksimal satu event per identitas setiap 4 detik.
  select count(*) into v_recent_count
  from public.analytics_events
  where occurred_at > now() - interval '4 seconds'
    and (
      (v_user_id is not null and user_id = v_user_id)
      or (
        v_user_id is null
        and user_id is null
        and visitor_id = p_visitor_id
      )
    );

  if v_recent_count > 0 then
    return false;
  end if;

  -- Pagar global diperiksa lebih dulu agar bucket identitas tidak dibuat saat
  -- kuota lintas identitas sudah habis. Penggantian UUID tamu tetap dibatasi.
  if not public.consume_analytics_rate_limit('global:minute', 60, 300) then
    return false;
  end if;

  if not public.consume_analytics_rate_limit('global:hour', 3600, 3000) then
    return false;
  end if;

  -- Rate limit per identitas: maksimal 120 event per jam.
  if not public.consume_analytics_rate_limit(
    'identity:' || md5(v_identity), 3600, 120
  ) then
    return false;
  end if;

  insert into public.analytics_events (path, user_id, visitor_id)
  values (v_path, v_user_id, p_visitor_id);

  return true;
end;
$$;

revoke all on function public.track_page_view(text, uuid) from public;
grant execute on function public.track_page_view(text, uuid) to anon, authenticated;

-- ============================================================================
-- SELESAI
-- ============================================================================
