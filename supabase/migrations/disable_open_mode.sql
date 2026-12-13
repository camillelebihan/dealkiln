-- Turn sign-in back on: remove open-mode access, then set REQUIRE_SIGN_IN=true in Vercel.
drop policy if exists "open mode companies" on public.companies;
drop policy if exists "open mode deals" on public.deals;
drop policy if exists "open mode notes" on public.company_notes;
drop policy if exists "open mode team read" on public.team_members;
