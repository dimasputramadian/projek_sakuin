-- ============================================================================
-- Sakuin V1.2 — Feedback & Visitor Analytics
-- Migration baru. Tidak mengubah migration 0001 maupun 0002.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABEL FEEDBACK
-- ----------------------------------------------------------------------------
-- Catatan admin sengaja tidak diberikan pada grant kolom untuk authenticated,
-- sehingga pemilik feedback tidak dapat membaca catatan internal admin.

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  category text not null check (
    category in ('feature_request', 'bug_report', 'ui_ux', 'other')
  ),
  message text not null check (
    char_length(btrim(message)) between 1 and 1000
  ),
  status text not null default 'pending' check (
    status in ('pending', 'reviewed', 'in_progress', 'resolved')
  ),
  admin_note text check (
    admin_note is null or char_length(admin_note) <= 2000
  ),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.feedback is
  'Masukan member Sakuin. Dibuat lewat RPC submit_feedback; status dan catatan admin hanya dapat diubah lewat RPC admin.';

create index if not exists idx_feedback_user_created
  on public.feedback(user_id, created_at desc);
create index if not exists idx_feedback_status_created
  on public.feedback(status, created_at desc);
create index if not exists idx_feedback_category_created
  on public.feedback(category, created_at desc);
create index if not exists idx_feedback_rating
  on public.feedback(rating);
create index if not exists idx_feedback_created
  on public.feedback(created_at desc);

drop trigger if exists trg_feedback_updated_at on public.feedback;
create trigger trg_feedback_updated_at
  before update on public.feedback
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. TABEL ANALYTICS MENTAH
-- ----------------------------------------------------------------------------
-- Tidak menyimpan IP mentah, user agent, fingerprint perangkat, query string,
-- isi transaksi, saldo, maupun path area admin/autentikasi. Identitas pengunjung
-- guest hanya berupa UUID pseudonim acak yang dibuat dan disimpan server dalam
-- cookie httpOnly.

create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  event_date date not null default ((now() at time zone 'Asia/Jakarta')::date),
  path text not null check (char_length(path) between 1 and 120),
  user_id uuid references auth.users(id) on delete set null,
  visitor_id uuid not null
);

comment on table public.analytics_events is
  'Event page view agregat. Hanya dapat ditulis lewat RPC track_page_view dan dibaca lewat RPC admin. Tidak ada akses langsung client.';

create index if not exists idx_analytics_events_date
  on public.analytics_events(event_date);
create index if not exists idx_analytics_events_occurred
  on public.analytics_events(occurred_at desc);
create index if not exists idx_analytics_events_visitor_time
  on public.analytics_events(visitor_id, occurred_at desc);
create index if not exists idx_analytics_events_user_time
  on public.analytics_events(user_id, occurred_at desc);
create index if not exists idx_analytics_events_path
  on public.analytics_events(path);

-- Penghitung rate limit atomik. Tabel ini hanya diakses oleh fungsi security
-- definer; client tidak memiliki grant apa pun. Bucket identity memakai hash
-- pseudonim, sedangkan bucket global membatasi lonjakan lintas identitas agar
-- penggantian UUID tamu tidak cukup untuk membanjiri analytics.
create table if not exists public.analytics_rate_limits (
  bucket_key text primary key,
  window_start timestamptz not null,
  event_count int not null default 0 check (event_count >= 0),
  updated_at timestamptz not null default now()
);

revoke all on table public.analytics_rate_limits from anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY
-- ----------------------------------------------------------------------------

alter table public.feedback enable row level security;
alter table public.analytics_events enable row level security;
alter table public.analytics_rate_limits enable row level security;

drop policy if exists "Users can view own feedback" on public.feedback;
create policy "Users can view own feedback"
  on public.feedback for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Admins can view all feedback" on public.feedback;
create policy "Admins can view all feedback"
  on public.feedback for select
  to authenticated
  using (public.is_admin());

-- Tidak ada policy INSERT/UPDATE/DELETE untuk client. Semua mutasi feedback
-- melewati RPC security definer yang memvalidasi sesi/role.
revoke all on table public.feedback from anon, authenticated;
grant select (id, user_id, rating, category, message, status, created_at, updated_at)
  on public.feedback to authenticated;

-- Analytics mentah tidak boleh diakses langsung oleh client, termasuk admin.
-- Admin hanya membaca hasil agregasi lewat RPC yang memeriksa role.
revoke all on table public.analytics_events from anon, authenticated;
revoke all on sequence public.analytics_events_id_seq from anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. PROTEKSI TAMPERING FEEDBACK
-- ----------------------------------------------------------------------------

create or replace function public.prevent_feedback_tampering()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.user_id <> old.user_id
    or new.rating <> old.rating
    or new.category <> old.category
    or new.message <> old.message
    or new.created_at <> old.created_at then
    raise exception 'Isi feedback tidak boleh diubah setelah dikirim.'
      using errcode = '42501';
  end if;

  -- auth.uid() null berarti service role / SQL Editor. Selain itu hanya admin
  -- yang boleh mengubah status/catatan, dan admin tidak bisa lewat UI biasa
  -- karena grant UPDATE langsung sudah dicabut.
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Hanya admin yang dapat meninjau feedback.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.prevent_feedback_tampering() from public;

drop trigger if exists trg_feedback_prevent_tampering on public.feedback;
create trigger trg_feedback_prevent_tampering
  before update on public.feedback
  for each row execute function public.prevent_feedback_tampering();

-- ----------------------------------------------------------------------------
-- 5. RPC MEMBER — KIRIM FEEDBACK
-- ----------------------------------------------------------------------------

create or replace function public.submit_feedback(
  p_rating int,
  p_category text,
  p_message text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_category text := lower(btrim(coalesce(p_category, '')));
  v_message text := btrim(coalesce(p_message, ''));
  v_recent_count int;
  v_daily_count int;
  v_feedback_id uuid;
begin
  if v_user_id is null then
    raise exception 'Sesi pengguna tidak valid.' using errcode = '42501';
  end if;

  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Rating harus berupa angka 1 sampai 5.' using errcode = '22023';
  end if;

  if v_category not in ('feature_request', 'bug_report', 'ui_ux', 'other') then
    raise exception 'Kategori feedback tidak valid.' using errcode = '22023';
  end if;

  if char_length(v_message) < 1 then
    raise exception 'Pesan feedback wajib diisi.' using errcode = '22023';
  end if;

  if char_length(v_message) > 1000 then
    raise exception 'Pesan feedback maksimal 1000 karakter.' using errcode = '22023';
  end if;

  -- Rate limit ringan: cegah spam klik ganda dan kiriman beruntun.
  select count(*) into v_recent_count
  from public.feedback
  where user_id = v_user_id
    and created_at > now() - interval '15 seconds';

  if v_recent_count > 0 then
    raise exception 'Tunggu sebentar sebelum mengirim masukan lagi.'
      using errcode = '42900';
  end if;

  select count(*) into v_daily_count
  from public.feedback
  where user_id = v_user_id
    and created_at > now() - interval '24 hours';

  if v_daily_count >= 20 then
    raise exception 'Batas masukan harian tercapai. Coba lagi besok.'
      using errcode = '42900';
  end if;

  insert into public.feedback (user_id, rating, category, message)
  values (v_user_id, p_rating, v_category, v_message)
  returning id into v_feedback_id;

  return v_feedback_id;
end;
$$;

revoke all on function public.submit_feedback(int, text, text) from public;
grant execute on function public.submit_feedback(int, text, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 6. RPC ADMIN — STATISTIK FEEDBACK
-- ----------------------------------------------------------------------------

create or replace function public.admin_feedback_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Akses admin diperlukan.' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'total', count(*),
    'average_rating', round(coalesce(avg(rating), 0)::numeric, 2),
    'pending', count(*) filter (where status = 'pending'),
    'reviewed', count(*) filter (where status = 'reviewed'),
    'in_progress', count(*) filter (where status = 'in_progress'),
    'resolved', count(*) filter (where status = 'resolved'),
    'rating_counts', jsonb_build_object(
      '1', count(*) filter (where rating = 1),
      '2', count(*) filter (where rating = 2),
      '3', count(*) filter (where rating = 3),
      '4', count(*) filter (where rating = 4),
      '5', count(*) filter (where rating = 5)
    )
  )
  into v_result
  from public.feedback;

  return v_result;
end;
$$;

revoke all on function public.admin_feedback_stats() from public;
grant execute on function public.admin_feedback_stats() to authenticated;

-- ----------------------------------------------------------------------------
-- 7. RPC ADMIN — DAFTAR FEEDBACK (SEARCH, FILTER, PAGINATION)
-- ----------------------------------------------------------------------------

create or replace function public.admin_list_feedback(
  p_search text default null,
  p_category text default null,
  p_rating int default null,
  p_status text default null,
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
  v_search text := nullif(btrim(coalesce(p_search, '')), '');
  v_category text := nullif(btrim(coalesce(p_category, '')), '');
  v_status text := nullif(btrim(coalesce(p_status, '')), '');
  v_page int := greatest(coalesce(p_page, 1), 1);
  v_page_size int := least(greatest(coalesce(p_page_size, 20), 1), 100);
  v_offset int := (v_page - 1) * v_page_size;
  v_items jsonb;
  v_total bigint;
begin
  if not public.is_admin() then
    raise exception 'Akses admin diperlukan.' using errcode = '42501';
  end if;

  if v_category is not null
    and v_category not in ('feature_request', 'bug_report', 'ui_ux', 'other') then
    raise exception 'Filter kategori tidak valid.' using errcode = '22023';
  end if;

  if p_rating is not null and (p_rating < 1 or p_rating > 5) then
    raise exception 'Filter rating tidak valid.' using errcode = '22023';
  end if;

  if v_status is not null
    and v_status not in ('pending', 'reviewed', 'in_progress', 'resolved') then
    raise exception 'Filter status tidak valid.' using errcode = '22023';
  end if;

  with filtered as (
    select
      f.id,
      f.user_id,
      coalesce(
        nullif(btrim(coalesce(pr.full_name, '')), ''),
        nullif(btrim(coalesce(u.raw_user_meta_data ->> 'full_name', '')), ''),
        split_part(u.email, '@', 1),
        'Tanpa Nama'
      ) as user_name,
      u.email::text as user_email,
      f.rating,
      f.category,
      f.message,
      f.status,
      f.admin_note,
      f.reviewed_at,
      f.created_at,
      f.updated_at
    from public.feedback f
    join auth.users u on u.id = f.user_id
    left join public.profiles pr on pr.id = f.user_id
    where (
      v_search is null
      or f.message ilike '%' || v_search || '%'
      or u.email ilike '%' || v_search || '%'
      or coalesce(pr.full_name, '') ilike '%' || v_search || '%'
      or coalesce(u.raw_user_meta_data ->> 'full_name', '') ilike '%' || v_search || '%'
    )
      and (v_category is null or f.category = v_category)
      and (p_rating is null or f.rating = p_rating)
      and (v_status is null or f.status = v_status)
  ),
  counted as (
    select count(*)::bigint as total
    from filtered
  ),
  page_rows as (
    select *
    from filtered
    order by created_at desc
    limit v_page_size
    offset v_offset
  )
  select
    coalesce(
      (
        select jsonb_agg(
          row_to_json(page_rows)::jsonb
          order by page_rows.created_at desc
        )
        from page_rows
      ),
      '[]'::jsonb
    ),
    (select total from counted)
  into v_items, v_total;

  return jsonb_build_object(
    'feedback', v_items,
    'total', v_total,
    'page', v_page,
    'page_size', v_page_size
  );
end;
$$;

revoke all on function public.admin_list_feedback(text, text, int, text, int, int) from public;
grant execute on function public.admin_list_feedback(text, text, int, text, int, int)
  to authenticated;

-- ----------------------------------------------------------------------------
-- 8. RPC ADMIN — DETAIL FEEDBACK
-- ----------------------------------------------------------------------------

create or replace function public.admin_get_feedback(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
begin
  if not public.is_admin() then
    raise exception 'Akses admin diperlukan.' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'id', f.id,
    'user_id', f.user_id,
    'user_name', coalesce(
      nullif(btrim(coalesce(pr.full_name, '')), ''),
      nullif(btrim(coalesce(u.raw_user_meta_data ->> 'full_name', '')), ''),
      split_part(u.email, '@', 1),
      'Tanpa Nama'
    ),
    'user_email', u.email::text,
    'rating', f.rating,
    'category', f.category,
    'message', f.message,
    'status', f.status,
    'admin_note', f.admin_note,
    'reviewed_at', f.reviewed_at,
    'created_at', f.created_at,
    'updated_at', f.updated_at
  )
  into v_item
  from public.feedback f
  join auth.users u on u.id = f.user_id
  left join public.profiles pr on pr.id = f.user_id
  where f.id = p_id;

  return v_item;
end;
$$;

revoke all on function public.admin_get_feedback(uuid) from public;
grant execute on function public.admin_get_feedback(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 9. RPC ADMIN — UBAH STATUS & CATATAN ADMIN
-- ----------------------------------------------------------------------------

create or replace function public.admin_update_feedback(
  p_id uuid,
  p_status text,
  p_admin_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text := lower(btrim(coalesce(p_status, '')));
  v_note text := nullif(btrim(coalesce(p_admin_note, '')), '');
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Akses admin diperlukan.' using errcode = '42501';
  end if;

  if v_status not in ('pending', 'reviewed', 'in_progress', 'resolved') then
    raise exception 'Status feedback tidak valid.' using errcode = '22023';
  end if;

  if v_note is not null and char_length(v_note) > 2000 then
    raise exception 'Catatan admin maksimal 2000 karakter.' using errcode = '22023';
  end if;

  update public.feedback
  set
    status = v_status,
    admin_note = v_note,
    reviewed_by = auth.uid(),
    reviewed_at = now()
  where id = p_id
  returning jsonb_build_object(
    'id', id,
    'status', status,
    'admin_note', admin_note,
    'reviewed_at', reviewed_at,
    'updated_at', updated_at
  ) into v_result;

  if v_result is null then
    raise exception 'Feedback tidak ditemukan.' using errcode = 'P0002';
  end if;

  return v_result;
end;
$$;

revoke all on function public.admin_update_feedback(uuid, text, text) from public;
grant execute on function public.admin_update_feedback(uuid, text, text)
  to authenticated;

-- ----------------------------------------------------------------------------
-- 10. RPC TRACKING — PAGE VIEW
-- ----------------------------------------------------------------------------

-- Mengambil satu jatah pada bucket rate limit secara atomik. Row lock membuat
-- request bersamaan tidak dapat lolos hanya karena membaca hitungan yang sama.
create or replace function public.consume_analytics_rate_limit(
  p_bucket_key text,
  p_window_seconds int,
  p_limit int
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_window_start timestamptz;
  v_count int;
begin
  if p_bucket_key is null
    or btrim(p_bucket_key) = ''
    or p_window_seconds <= 0
    or p_limit <= 0 then
    return false;
  end if;

  -- Baris baru mulai dari 0, lalu diisi tepat satu kali pada langkah di bawah.
  -- Ini mencegah event pertama terhitung dua kali.
  insert into public.analytics_rate_limits (
    bucket_key, window_start, event_count, updated_at
  )
  values (p_bucket_key, v_now, 0, v_now)
  on conflict (bucket_key) do nothing;

  select window_start, event_count into v_window_start, v_count
  from public.analytics_rate_limits
  where bucket_key = p_bucket_key
  for update;

  if v_window_start is null
    or v_window_start <= v_now - make_interval(secs => p_window_seconds) then
    update public.analytics_rate_limits
    set window_start = v_now,
        event_count = 1,
        updated_at = v_now
    where bucket_key = p_bucket_key;
    return true;
  end if;

  if v_count >= p_limit then
    update public.analytics_rate_limits
    set updated_at = v_now
    where bucket_key = p_bucket_key;
    return false;
  end if;

  update public.analytics_rate_limits
  set event_count = v_count + 1,
      updated_at = v_now
  where bucket_key = p_bucket_key;

  return true;
end;
$$;

revoke all on function public.consume_analytics_rate_limit(text, int, int)
  from public, authenticated, anon;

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

-- ----------------------------------------------------------------------------
-- 11. RPC ADMIN — RINGKASAN ANALYTICS
-- ----------------------------------------------------------------------------

create or replace function public.admin_analytics_overview(p_days int default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days int := least(greatest(coalesce(p_days, 30), 7), 365);
  v_since timestamptz := now() - make_interval(days => v_days);
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_total_page_views bigint;
  v_period_page_views bigint;
  v_unique_visitors bigint;
  v_active_users bigint;
  v_guest_page_views bigint;
  v_authenticated_page_views bigint;
  v_unique_guests bigint;
  v_unique_authenticated bigint;
  v_daily jsonb;
  v_monthly jsonb;
  v_popular_pages jsonb;
  v_active_registered_users jsonb;
begin
  if not public.is_admin() then
    raise exception 'Akses admin diperlukan.' using errcode = '42501';
  end if;

  select count(*) into v_total_page_views
  from public.analytics_events;

  select
    count(*),
    count(distinct coalesce(user_id::text, 'g:' || visitor_id::text)),
    count(distinct user_id),
    count(*) filter (where user_id is null),
    count(*) filter (where user_id is not null),
    count(distinct visitor_id) filter (where user_id is null),
    count(distinct user_id) filter (where user_id is not null)
  into
    v_period_page_views,
    v_unique_visitors,
    v_active_users,
    v_guest_page_views,
    v_authenticated_page_views,
    v_unique_guests,
    v_unique_authenticated
  from public.analytics_events
  where occurred_at >= v_since;

  with day_series as (
    select (v_today - gs) as day
    from generate_series(0, v_days - 1) as gs
  ),
  daily as (
    select
      d.day,
      count(e.id)::bigint as page_views,
      count(distinct coalesce(e.user_id::text, 'g:' || e.visitor_id::text))::bigint
        as unique_visitors,
      count(distinct e.user_id)::bigint as active_users
    from day_series d
    left join public.analytics_events e on e.event_date = d.day
    group by d.day
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'date', to_char(day, 'YYYY-MM-DD'),
        'page_views', page_views,
        'unique_visitors', unique_visitors,
        'active_users', active_users
      )
      order by day
    ),
    '[]'::jsonb
  )
  into v_daily
  from daily;

  with month_series as (
    select (
      date_trunc('month', now() at time zone 'Asia/Jakarta')
      - ((11 - gs) * interval '1 month')
    )::date as month_start
    from generate_series(0, 11) as gs
  ),
  monthly as (
    select
      m.month_start,
      count(e.id)::bigint as page_views,
      count(distinct coalesce(e.user_id::text, 'g:' || e.visitor_id::text))::bigint
        as unique_visitors
    from month_series m
    left join public.analytics_events e
      on e.event_date >= m.month_start
      and e.event_date < (m.month_start + interval '1 month')::date
    group by m.month_start
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'month', to_char(month_start, 'YYYY-MM'),
        'page_views', page_views,
        'unique_visitors', unique_visitors
      )
      order by month_start
    ),
    '[]'::jsonb
  )
  into v_monthly
  from monthly;

  with popular as (
    select
      path,
      count(*)::bigint as page_views,
      count(distinct coalesce(user_id::text, 'g:' || visitor_id::text))::bigint
        as unique_visitors
    from public.analytics_events
    where occurred_at >= v_since
    group by path
    order by page_views desc
    limit 10
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'path', path,
        'page_views', page_views,
        'unique_visitors', unique_visitors
      )
      order by page_views desc
    ),
    '[]'::jsonb
  )
  into v_popular_pages
  from popular;

  with recent as (
    select
      user_id,
      max(occurred_at) as last_active_at,
      count(*)::bigint as page_views
    from public.analytics_events
    where user_id is not null
      and occurred_at >= v_since
    group by user_id
    order by max(occurred_at) desc
    limit 12
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'user_id', r.user_id,
        'full_name', coalesce(
          nullif(btrim(coalesce(pr.full_name, '')), ''),
          nullif(btrim(coalesce(u.raw_user_meta_data ->> 'full_name', '')), ''),
          split_part(u.email, '@', 1),
          'Tanpa Nama'
        ),
        'email', u.email::text,
        'role', coalesce(ur.role, 'member'),
        'last_active_at', r.last_active_at,
        'page_views', r.page_views
      )
      order by r.last_active_at desc
    ),
    '[]'::jsonb
  )
  into v_active_registered_users
  from recent r
  join auth.users u on u.id = r.user_id
  left join public.profiles pr on pr.id = r.user_id
  left join public.user_roles ur on ur.user_id = r.user_id;

  return jsonb_build_object(
    'period_days', v_days,
    'total_page_views', v_total_page_views,
    'period_page_views', v_period_page_views,
    'unique_visitors', v_unique_visitors,
    'active_users', v_active_users,
    'guest_page_views', v_guest_page_views,
    'authenticated_page_views', v_authenticated_page_views,
    'unique_guests', v_unique_guests,
    'unique_authenticated', v_unique_authenticated,
    'daily', v_daily,
    'monthly', v_monthly,
    'popular_pages', v_popular_pages,
    'active_registered_users', v_active_registered_users
  );
end;
$$;

revoke all on function public.admin_analytics_overview(int) from public;
grant execute on function public.admin_analytics_overview(int) to authenticated;

-- ============================================================================
-- SELESAI
-- ============================================================================
