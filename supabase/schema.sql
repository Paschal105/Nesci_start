-- ─── NESCI DATABASE SCHEMA ──────────────────────────────────────────────────
-- Paste this whole file into Supabase → SQL Editor → Run.
-- Safe to run more than once.

-- One row per user: what they're into and where they usually are.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  interests text[] not null default '{}',
  home_city text,
  created_at timestamptz not null default now()
);

-- If profiles was created earlier without these columns, add them.
-- Existing columns (e.g. email, display_name) and any sign-up trigger are left alone.
alter table public.profiles add column if not exists interests text[] not null default '{}';
alter table public.profiles add column if not exists home_city text;

alter table public.profiles enable row level security;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id);

-- Events people submit (networking, underground, free…).
-- New submissions are hidden until you set approved = true.
create table if not exists public.community_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text not null check (
    category in ('dining', 'networking', 'underground', 'free', 'music', 'sports', 'arts')
  ),
  venue text not null,
  lat double precision not null,
  lng double precision not null,
  starts_at timestamptz, -- empty when the date isn't known yet
  is_free boolean not null default false,
  url text,
  submitted_by uuid references auth.users (id) on delete set null default auth.uid(),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- For databases created before dates became optional
alter table public.community_events alter column starts_at drop not null;

alter table public.community_events enable row level security;

drop policy if exists "Anyone reads approved events" on public.community_events;
create policy "Anyone reads approved events" on public.community_events
  for select using (approved);

drop policy if exists "Signed-in users submit events" on public.community_events;
create policy "Signed-in users submit events" on public.community_events
  for insert to authenticated
  with check (submitted_by = auth.uid() and approved = false);

-- ── "About you" (all optional, private: only the user can read their row) ──
alter table public.profiles add column if not exists goals text[] not null default '{}';
alter table public.profiles add column if not exists relationship text;
alter table public.profiles add column if not exists faith text;
alter table public.profiles add column if not exists five_year_vision text;

-- ── Saved events ──
-- A copy of the event is kept, because events come from outside sources.
-- status: 'saved' → asked "still going?" the day before → 'going' or 'not_going'
create table if not exists public.saved_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  event_id text not null,
  event jsonb not null,
  event_date timestamptz, -- empty when the event has no date yet
  status text not null default 'saved' check (status in ('saved', 'going', 'not_going')),
  created_at timestamptz not null default now(),
  unique (user_id, event_id)
);

alter table public.saved_events enable row level security;

drop policy if exists "Users manage own saved events" on public.saved_events;
create policy "Users manage own saved events" on public.saved_events
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ── Hosts (promoters, campus groups, churches, venues, community groups) ──
-- Anyone signed in can create a host page. You verify a host by setting
-- verified = true in the Table Editor; a verified host's events go live
-- immediately, without you approving each one.
create table if not exists public.hosts (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  kind text not null default 'community' check (kind in ('promoter', 'campus', 'church', 'venue', 'community', 'business')),
  city text,
  bio text,
  website text,
  instagram text,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.hosts enable row level security;

drop policy if exists "Anyone reads hosts" on public.hosts;
create policy "Anyone reads hosts" on public.hosts for select using (true);

drop policy if exists "Users create own host page" on public.hosts;
create policy "Users create own host page" on public.hosts
  for insert to authenticated with check (owner = auth.uid() and verified = false);

drop policy if exists "Owners edit own host page" on public.hosts;
create policy "Owners edit own host page" on public.hosts
  for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

-- Owners can edit their page but never mark themselves verified
revoke update on public.hosts from authenticated;
grant update (name, kind, city, bio, website, instagram) on public.hosts to authenticated;

-- Community events can be posted as a host
alter table public.community_events add column if not exists host_id uuid references public.hosts (id) on delete set null;

-- Verified hosts' events are approved straight away; everyone else's wait for review
drop policy if exists "Signed-in users submit events" on public.community_events;
create policy "Signed-in users submit events" on public.community_events
  for insert to authenticated
  with check (
    submitted_by = auth.uid()
    and (host_id is null or exists (select 1 from public.hosts h where h.id = host_id and h.owner = auth.uid()))
    and (
      approved = false
      or exists (select 1 from public.hosts h where h.id = host_id and h.owner = auth.uid() and h.verified)
    )
  );

-- Hosts can see their own events, approved or not (for their dashboard)
drop policy if exists "Hosts read own events" on public.community_events;
create policy "Hosts read own events" on public.community_events
  for select to authenticated using (submitted_by = auth.uid());

-- ── "I'm going" counts ──
-- Going = a saved event with status 'going'. This returns only the number of
-- people going to each event — never who.
create or replace function public.going_counts(ids text[])
returns table (event_id text, going bigint)
language sql stable security definer set search_path = public as $$
  select s.event_id, count(*) from public.saved_events s
  where s.status = 'going' and s.event_id = any(ids)
  group by s.event_id;
$$;
grant execute on function public.going_counts(text[]) to anon, authenticated;

-- ─── Delete my account ──────────────────────────────────────────────────────
-- Lets a signed-in person delete themselves and everything that's theirs,
-- without the app ever holding the admin (service_role) key. It can only
-- ever delete the caller: it uses auth.uid(), never an id passed in.
-- Deleting the sign-in also removes their profile, saved events and host page
-- (on delete cascade); events they posted are removed here first.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Not signed in';
  end if;
  delete from public.community_events where submitted_by = me;
  delete from auth.users where id = me;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ─── Safety check: every table must have Row Level Security ─────────────────
-- If someone adds a table and forgets RLS, running this file stops with an
-- error naming it, instead of leaving that table open to anyone.
do $$
declare
  open_tables text;
begin
  select string_agg(tablename, ', ') into open_tables
  from pg_tables
  where schemaname = 'public' and not rowsecurity;
  if open_tables is not null then
    raise exception 'These tables have no Row Level Security: %', open_tables;
  end if;
end
$$;
