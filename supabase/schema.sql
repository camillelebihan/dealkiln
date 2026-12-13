-- Dealkiln schema. Run once in the Supabase SQL editor.
-- Access model: only people whose email is in team_members can read or write anything.

create extension if not exists "pgcrypto";

-- ---------- Team ----------
create table if not exists public.team_members (
  email      text primary key,
  role       text not null default 'member' check (role in ('admin', 'member')),
  added_at   timestamptz not null default now()
);

create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.team_members
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ---------- Companies ----------
create table if not exists public.companies (
  id                 uuid primary key default gen_random_uuid(),
  dealroom_uuid      text unique,
  name               text not null,
  tagline            text,
  website            text,
  logo_url           text,
  hq_city            text,
  hq_country         text,
  sectors            text[] not null default '{}',
  tags               text[] not null default '{}',
  total_funding_usd  numeric,
  valuation_usd      numeric,
  employees          integer,
  founded_year       integer,
  last_round         text,
  watchlist          boolean not null default false,
  summary            text,
  source             text not null default 'manual' check (source in ('manual', 'csv', 'dealroom')),
  synced_at          timestamptz,
  created_by         text default (auth.jwt() ->> 'email'),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists companies_name_idx on public.companies (lower(name));
create index if not exists companies_sectors_idx on public.companies using gin (sectors);

-- ---------- Deal-flow pipeline ----------
do $$ begin
  create type public.deal_stage as enum ('sourcing', 'screening', 'analysis', 'ic', 'closed', 'passed');
exception when duplicate_object then null; end $$;

create table if not exists public.deals (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null references public.companies (id) on delete cascade,
  stage          public.deal_stage not null default 'sourcing',
  round_type     text,
  ask_usd        numeric,
  pre_money_usd  numeric,
  thesis         text,
  risks          text,
  owner          text default (auth.jwt() ->> 'email'),
  next_step      text,
  due_date       date,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists deals_stage_idx on public.deals (stage);

-- ---------- Team notes on companies ----------
create table if not exists public.company_notes (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references public.companies (id) on delete cascade,
  author       text not null default (auth.jwt() ->> 'email'),
  body         text not null,
  created_at   timestamptz not null default now()
);

-- ---------- updated_at ----------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists companies_touch on public.companies;
create trigger companies_touch before update on public.companies
  for each row execute function public.touch_updated_at();

drop trigger if exists deals_touch on public.deals;
create trigger deals_touch before update on public.deals
  for each row execute function public.touch_updated_at();

-- ---------- Row level security ----------
alter table public.team_members  enable row level security;
alter table public.companies     enable row level security;
alter table public.deals         enable row level security;
alter table public.company_notes enable row level security;

drop policy if exists "members read team" on public.team_members;
create policy "members read team" on public.team_members
  for select using (public.is_member());

drop policy if exists "members all companies" on public.companies;
create policy "members all companies" on public.companies
  for all using (public.is_member()) with check (public.is_member());

drop policy if exists "members all deals" on public.deals;
create policy "members all deals" on public.deals
  for all using (public.is_member()) with check (public.is_member());

drop policy if exists "members read notes" on public.company_notes;
create policy "members read notes" on public.company_notes
  for select using (public.is_member());

drop policy if exists "members write own notes" on public.company_notes;
create policy "members write own notes" on public.company_notes
  for insert with check (public.is_member() and author = (auth.jwt() ->> 'email'));

drop policy if exists "authors delete own notes" on public.company_notes;
create policy "authors delete own notes" on public.company_notes
  for delete using (public.is_member() and author = (auth.jwt() ->> 'email'));

-- ---------- Add your team ----------
-- insert into public.team_members (email, role) values
--   ('you@example.com', 'admin'),
--   ('teammate@example.com', 'member');
