import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

/** Signed-in user who is on the team. Redirects otherwise. Use in pages and server actions. */
export async function requireMember() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: member } = await supabase
    .from('team_members')
    .select('email, role')
    .ilike('email', user.email ?? '')
    .maybeSingle();
  if (!member) redirect('/login?error=not-on-team');
  return { supabase, user, member };
}

/** Same check for API routes: returns null instead of redirecting. */
export async function memberOrNull() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: member } = await supabase
    .from('team_members')
    .select('email')
    .ilike('email', user.email ?? '')
    .maybeSingle();
  return member ? { supabase, user } : null;
}
