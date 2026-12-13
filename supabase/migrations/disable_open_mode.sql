-- Turn sign-in back on: remove open-mode access, then set REQUIRE_SIGN_IN=true in Vercel.
drop policy if exists "open mode companies" on public.companies;
drop policy if exists "open mode deals" on public.deals;
drop policy if exists "open mode notes" on public.company_notes;
drop policy if exists "open mode team read" on public.team_members;
drop policy if exists "open mode investors" on public.investors;
drop policy if exists "open mode company_investors" on public.company_investors;
drop policy if exists "open mode funding_rounds" on public.funding_rounds;
drop policy if exists "open mode company_metrics" on public.company_metrics;
