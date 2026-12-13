-- Open mode: the app works without sign-in.
-- The server talks to Supabase as the "anon" role, so anon gets full access to the app's tables.
-- Undo with disable_open_mode.sql before you turn REQUIRE_SIGN_IN back on.

create policy "open mode companies" on public.companies
  for all to anon using (true) with check (true);

create policy "open mode deals" on public.deals
  for all to anon using (true) with check (true);

create policy "open mode notes" on public.company_notes
  for all to anon using (true) with check (true);

create policy "open mode team read" on public.team_members
  for select to anon using (true);
