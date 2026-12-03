-- ============================================================================
-- Sakuin v1.1 — Feedback & User Analytics Foundation
-- Timezone default: Asia/Jakarta
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

-- Feedback table: menyimpan feedback pengguna
create table if not exists public.feedbacks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  -- NULL means anonymous feedback
  rating smallint check (rating >= 1 and rating <= 5),
  category text not null check (category in ('feature_suggestion', 'bug_report', 'ui_ux', 'other')),
  message text not null check (char_length(trim(message)) <= 1000),
  created_at timestamptz not null default (timezone('Asia/Jakarta', now())),
  resolved_at timestamptz,
  status text not null default 'pending'
     check (status in ('pending', 'reviewed', 'in_progress', 'resolved')),
  admin_notes text
);

-- Visit events table: mencatat kunjungan secara minimal
create table if not exists public.visit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  -- NULL means anonymous visit
  path text not null,
  referrer text,
  created_at timestamptz not null default (timezone('Asia/Jakarta', now())),
  session_id text
);

-- User roles table: fondasi role member dan admin yang dikelola secara aman
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'member'
    check (role in ('member', 'admin')),
  assigned_at timestamptz not null default (timezone('Asia/Jakarta', now())),
  assigned_by uuid references auth.users(id) on delete set null,
  constraint unique_user_role unique (user_id)
);

-- ----------------------------------------------------------------------------
-- 2. INDEXES
-- ----------------------------------------------------------------------------

create index if not exists idx_feedbacks_user_id on public.feedbacks(user_id);
create index if not exists idx_feedbacks_status on public.feedbacks(status);
create index if not exists idx_feedbacks_created on public.feedbacks(created_at desc);

create index if not exists idx_visit_events_user_id on public.visit_events(user_id);
create index if not exists idx_visit_events_path on public.visit_events(path);
create index if not exists idx_visit_events_created on public.visit_events(created_at desc);
create index if not exists idx_visit_events_session on public.visit_events(session_id);

create index if not exists idx_user_roles_role on public.user_roles(role);

-- ----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

alter table public.feedbacks enable row level security;
alter table public.visit_events enable row level security;
alter table public.user_roles enable row level security;

-- Feedback policies
-- Users can only view their own feedback (or anonymous feedback without user_id)
create policy "Users can view own feedback"
  on public.feedbacks for select using (
    auth.uid() = user_id or user_id is null
  );
create policy "Users can insert own feedback"
  on public.feedbacks for insert with check (
    auth.uid() = user_id or (user_id is null and true)
  );
create policy "Admins can view all feedback"
  on public.feedbacks for select using (
    exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin')
  );
create policy "Admins can update feedback status"
  on public.feedbacks for update using (
    exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin')
  );

-- Visit event policies
-- Users can view their own visit events (or anonymous without user_id)
create policy "Users can view own visit events"
  on public.visit_events for select using (
    auth.uid() = user_id or user_id is null
  );
-- Anonymous visits are allowed insert (pseudonymous/aggregated only)
create policy "Allow anonymous visit event insert"
  on public.visit_events for insert with check (true);
-- Admins can view all visit events
create policy "Admins can view all visit events"
  on public.visit_events for select using (
    exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin')
  );

-- User role policies
-- Users can view their own role
create policy "Users can view own role"
  on public.user_roles for select using (auth.uid() = user_id);
-- Only admins can assign/change roles
create policy "Admins can manage roles"
  on public.user_roles for all using (
    exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin')
  );

-- ----------------------------------------------------------------------------
-- 4. HELPERS & TRIGGERS
-- ----------------------------------------------------------------------------

create or replace function public.handle_feedback_status()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'resolved' then
    new.resolved_at = now();
  else
    new.resolved_at = null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_feedbacks_status on public.feedbacks;
create trigger trg_feedbacks_status
  before update on public.feedbacks
  for each row execute function public.handle_feedback_status();

comment on table public.feedbacks is 'User feedback entries with status tracking (pending, reviewed, in_progress, resolved)';
comment on table public.visit_events is 'Minimal visit tracking pseudonymous/aggregated, no raw IP or device fingerprinting';
comment on table public.user_roles is 'Safe role management for member and admin, assigned by admin only';