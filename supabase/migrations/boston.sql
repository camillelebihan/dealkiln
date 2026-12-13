-- Boston edition: neighbourhoods, universities, investors, funding rounds and yearly metrics.

alter table public.companies
  add column if not exists neighborhood  text,
  add column if not exists universities  text[] not null default '{}',
  add column if not exists is_unicorn    boolean not null default false,
  add column if not exists description   text,
  add column if not exists people        jsonb not null default '[]'::jsonb,
  add column if not exists revenue_usd   numeric;

create index if not exists companies_city_idx on public.companies (hq_city);
create index if not exists companies_universities_idx on public.companies using gin (universities);

create table if not exists public.investors (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique,
  kind          text not null default 'VC' check (kind in ('VC', 'Angel', 'Corporate', 'Accelerator', 'University', 'Other')),
  city          text,
  neighborhood  text,
  website       text,
  focus         text[] not null default '{}',
  summary       text,
  created_at    timestamptz not null default now()
);

create table if not exists public.company_investors (
  company_id   uuid not null references public.companies (id) on delete cascade,
  investor_id  uuid not null references public.investors (id) on delete cascade,
  stage        text,
  primary key (company_id, investor_id)
);
create index if not exists company_investors_investor_idx on public.company_investors (investor_id);

create table if not exists public.funding_rounds (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null references public.companies (id) on delete cascade,
  round_date     date,
  round_type     text,
  amount_usd     numeric,
  valuation_usd  numeric,
  investors      text[] not null default '{}',
  created_at     timestamptz not null default now()
);
create index if not exists funding_rounds_company_idx on public.funding_rounds (company_id);

create table if not exists public.company_metrics (
  company_id     uuid not null references public.companies (id) on delete cascade,
  year           integer not null,
  valuation_usd  numeric,
  revenue_usd    numeric,
  employees      integer,
  primary key (company_id, year)
);

alter table public.deals add column if not exists lead_investor_id uuid references public.investors (id) on delete set null;
create index if not exists deals_lead_investor_idx on public.deals (lead_investor_id);

alter table public.investors         enable row level security;
alter table public.company_investors enable row level security;
alter table public.funding_rounds    enable row level security;
alter table public.company_metrics   enable row level security;

do $$
declare t text;
begin
  foreach t in array array['investors', 'company_investors', 'funding_rounds', 'company_metrics'] loop
    execute format('drop policy if exists "members all %1$s" on public.%1$I', t);
    execute format('create policy "members all %1$s" on public.%1$I for all to authenticated using ((select private.is_member())) with check ((select private.is_member()))', t);
    -- Open mode (sign-in off). Removed by disable_open_mode.sql.
    execute format('drop policy if exists "open mode %1$s" on public.%1$I', t);
    execute format('create policy "open mode %1$s" on public.%1$I for all to anon using (true) with check (true)', t);
  end loop;
end $$;
