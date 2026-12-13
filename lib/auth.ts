import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

/**
 * Sign-in is off unless REQUIRE_SIGN_IN=true.
 * Open mode: everyone who opens the site acts as OPEN_MODE_EMAIL (set it in Vercel).
 * To turn sign-in back on: set REQUIRE_SIGN_IN=true in Vercel and run
 * supabase/migrations/disable_open_mode.sql in Supabase.
 */
export const SIGN_IN_REQUIRED = process.env.REQUIRE_SIGN_IN === 'true';
const OPEN_MODE_EMAIL = process.env.OPEN_MODE_EMAIL || 'owner';

export async function requireMember() {
  const supabase = await createClient();

  if (!SIGN_IN_REQUIRED) {
    return { supabase, user: { email: OPEN_MODE_EMAIL }, member: { email: OPEN_MODE_EMAIL, role: 'admin' } };
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: member } = await supabase
    .from('team_members')
    .select('email, role')
    .ilike('email', user.email ?? '')
    .maybeSingle();
  if (!member) redirect('/login?error=not-on-team');
  return { supabase, user: { email: user.email ?? '' }, member };
}
