-- ============================================================================
-- Sakuin V1.1 — Admin Role Foundation
-- Migration baru. Tidak mengubah migration 0001.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABEL USER_ROLES
-- ----------------------------------------------------------------------------

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.user_roles is
  'Role aplikasi per pengguna. Default member. Perubahan role hanya boleh dilakukan lewat SQL Editor / service role.';

create index if not exists idx_user_roles_role on public.user_roles(role);

-- ----------------------------------------------------------------------------
-- 2. UPDATED_AT TRIGGER
-- ----------------------------------------------------------------------------

drop trigger if exists trg_user_roles_updated_at on public.user_roles;
create trigger trg_user_roles_updated_at
  before update on public.user_roles
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. BACKFILL SEMUA PENGGUNA EXISTING SEBAGAI MEMBER
-- ----------------------------------------------------------------------------

insert into public.user_roles (user_id, role)
select id, 'member'
from auth.users
on conflict (user_id) do nothing;

-- ----------------------------------------------------------------------------
-- 4. BOOTSTRAP ROLE UNTUK PENGGUNA BARU
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_roles (user_id, role)
  values (new.id, 'member')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user_role() from public;

drop trigger if exists on_auth_user_created_role on auth.users;
create trigger on_auth_user_created_role
  after insert on auth.users
  for each row execute function public.handle_new_user_role();

-- ----------------------------------------------------------------------------
-- 5. HELPER ROLE (SECURITY DEFINER, TANPA RECURSIVE RLS)
-- ----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ----------------------------------------------------------------------------
-- 6. PROTEKSI PRIVILEGE ESCALATION
-- ----------------------------------------------------------------------------
-- Tabel tidak memiliki policy INSERT/UPDATE/DELETE untuk anon/authenticated.
-- Trigger berikut menjadi lapisan pertahanan tambahan jika suatu saat ada
-- policy yang keliru ditambahkan.

create or replace function public.prevent_user_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.user_id <> old.user_id then
    raise exception 'Role pengguna tidak boleh dipindahkan ke pengguna lain.'
      using errcode = '42501';
  end if;

  -- auth.uid() null berarti perubahan dilakukan lewat SQL Editor / service role.
  -- Semua perubahan dari sesi pengguna (termasuk admin) ditolak agar tidak ada
  -- jalur eskalasi hak akses dari aplikasi.
  if auth.uid() is not null then
    raise exception 'Role hanya dapat diubah lewat SQL Editor atau service role.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.prevent_user_role_escalation() from public;

drop trigger if exists trg_user_roles_prevent_escalation on public.user_roles;
create trigger trg_user_roles_prevent_escalation
  before update on public.user_roles
  for each row execute function public.prevent_user_role_escalation();

-- ----------------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY
-- ----------------------------------------------------------------------------

alter table public.user_roles enable row level security;

drop policy if exists "Users can view own role" on public.user_roles;
create policy "Users can view own role"
  on public.user_roles for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Admins can view all roles" on public.user_roles;
create policy "Admins can view all roles"
  on public.user_roles for select
  to authenticated
  using (public.is_admin());

-- Admin hanya boleh membaca data profil dasar (nama, avatar, tanggal daftar).
-- Data keuangan pribadi (dompet, transaksi, tabungan) tetap tertutup oleh RLS
-- masing-masing tabel karena tidak ada policy admin di tabel tersebut.
drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles"
  on public.profiles for select
  to authenticated
  using (public.is_admin());

-- Tidak ada akses tulis langsung dari client.
revoke insert, update, delete on public.user_roles from anon, authenticated;
grant select on public.user_roles to authenticated;

-- ----------------------------------------------------------------------------
-- 8. RPC ADMIN — RINGKASAN DASHBOARD
-- ----------------------------------------------------------------------------

create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_month_start date := date_trunc('month', now() at time zone 'Asia/Jakarta')::date;
  v_next_month date := (date_trunc('month', now() at time zone 'Asia/Jakarta') + interval '1 month')::date;
  v_total_users bigint;
  v_admin_count bigint;
  v_member_count bigint;
  v_today_users bigint;
  v_month_users bigint;
  v_growth jsonb;
begin
  if not public.is_admin() then
    raise exception 'Akses admin diperlukan.' using errcode = '42501';
  end if;

  select count(*) into v_total_users from auth.users;

  select count(*) into v_admin_count
  from public.user_roles
  where role = 'admin';

  select count(*) into v_member_count
  from public.user_roles
  where role = 'member';

  select count(*) into v_today_users
  from auth.users
  where (created_at at time zone 'Asia/Jakarta')::date = v_today;

  select count(*) into v_month_users
  from auth.users
  where (created_at at time zone 'Asia/Jakarta')::date >= v_month_start
    and (created_at at time zone 'Asia/Jakarta')::date < v_next_month;

  with month_series as (
    select (
      date_trunc('month', now() at time zone 'Asia/Jakarta')
      - ((11 - gs) * interval '1 month')
    )::date as month_start
    from generate_series(0, 11) as gs
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'month', to_char(m.month_start, 'YYYY-MM'),
        'new_users', (
          select count(*)
          from auth.users u
          where (u.created_at at time zone 'Asia/Jakarta')::date >= m.month_start
            and (u.created_at at time zone 'Asia/Jakarta')::date
              < (m.month_start + interval '1 month')::date
        ),
        'total_users', (
          select count(*)
          from auth.users u
          where (u.created_at at time zone 'Asia/Jakarta')::date
            < (m.month_start + interval '1 month')::date
        )
      )
      order by m.month_start
    ),
    '[]'::jsonb
  )
  into v_growth
  from month_series m;

  return jsonb_build_object(
    'total_users', v_total_users,
    'admin_count', v_admin_count,
    'member_count', v_member_count,
    'today_users', v_today_users,
    'month_users', v_month_users,
    'growth', v_growth
  );
end;
$$;

revoke all on function public.admin_dashboard_stats() from public;
grant execute on function public.admin_dashboard_stats() to authenticated;

-- ----------------------------------------------------------------------------
-- 9. RPC ADMIN — DAFTAR PENGGUNA (SEARCH, FILTER, PAGINATION)
-- ----------------------------------------------------------------------------

create or replace function public.admin_list_users(
  p_search text default null,
  p_role text default null,
  p_page int default 1,
  p_page_size int default 20
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_search text := nullif(trim(coalesce(p_search, '')), '');
  v_role text := nullif(trim(coalesce(p_role, '')), '');
  v_page int := greatest(coalesce(p_page, 1), 1);
  v_page_size int := least(greatest(coalesce(p_page_size, 20), 1), 100);
  v_offset int := (v_page - 1) * v_page_size;
  v_users jsonb;
  v_total bigint;
begin
  if not public.is_admin() then
    raise exception 'Akses admin diperlukan.' using errcode = '42501';
  end if;

  if v_role is not null and v_role not in ('admin', 'member') then
    raise exception 'Filter role tidak valid.' using errcode = '22023';
  end if;

  with filtered as (
    select
      u.id as user_id,
      u.email::text as email,
      coalesce(
        nullif(trim(coalesce(p.full_name, '')), ''),
        nullif(trim(coalesce(u.raw_user_meta_data ->> 'full_name', '')), ''),
        split_part(u.email, '@', 1),
        'Tanpa Nama'
      ) as full_name,
      p.avatar_url,
      coalesce(r.role, 'member') as role,
      u.created_at as registered_at
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.user_roles r on r.user_id = u.id
    where (
      v_search is null
      or u.email ilike '%' || v_search || '%'
      or coalesce(p.full_name, '') ilike '%' || v_search || '%'
      or coalesce(u.raw_user_meta_data ->> 'full_name', '') ilike '%' || v_search || '%'
    )
      and (v_role is null or coalesce(r.role, 'member') = v_role)
  ),
  counted as (
    select count(*)::bigint as total
    from filtered
  ),
  page_rows as (
    select *
    from filtered
    order by registered_at desc
    limit v_page_size
    offset v_offset
  )
  select
    coalesce(
      (
        select jsonb_agg(
          row_to_json(page_rows)::jsonb
          order by page_rows.registered_at desc
        )
        from page_rows
      ),
      '[]'::jsonb
    ),
    (select total from counted)
  into v_users, v_total;

  return jsonb_build_object(
    'users', v_users,
    'total', v_total,
    'page', v_page,
    'page_size', v_page_size
  );
end;
$$;

revoke all on function public.admin_list_users(text, text, int, int) from public;
grant execute on function public.admin_list_users(text, text, int, int) to authenticated;

-- ----------------------------------------------------------------------------
-- 10. RPC ADMIN — DETAIL PROFIL PENGGUNA
-- ----------------------------------------------------------------------------

create or replace function public.admin_get_user(p_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user jsonb;
begin
  if not public.is_admin() then
    raise exception 'Akses admin diperlukan.' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'user_id', u.id,
    'email', u.email::text,
    'full_name', coalesce(
      nullif(trim(coalesce(p.full_name, '')), ''),
      nullif(trim(coalesce(u.raw_user_meta_data ->> 'full_name', '')), ''),
      split_part(u.email, '@', 1),
      'Tanpa Nama'
    ),
    'avatar_url', p.avatar_url,
    'role', coalesce(r.role, 'member'),
    'registered_at', u.created_at
  )
  into v_user
  from auth.users u
  left join public.profiles p on p.id = u.id
  left join public.user_roles r on r.user_id = u.id
  where u.id = p_user_id;

  return v_user;
end;
$$;

revoke all on function public.admin_get_user(uuid) from public;
grant execute on function public.admin_get_user(uuid) to authenticated;

-- ============================================================================
-- SELESAI
-- ============================================================================
