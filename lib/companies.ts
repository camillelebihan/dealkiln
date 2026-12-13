import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { CompanyInput } from '@/lib/types';

/**
 * Save a batch of companies without creating duplicates.
 * Dealroom records match on dealroom_uuid; others match on name (case-insensitive).
 * Fields that are empty in the incoming record never overwrite saved values,
 * so team edits (tags, summary, watchlist) survive a re-sync.
 */
export async function saveCompanies(supabase: SupabaseClient, rows: CompanyInput[]) {
  const clean = rows.filter((r) => r.name && r.name.trim());
  if (!clean.length) return { inserted: 0, updated: 0 };

  const uuids = clean.map((r) => r.dealroom_uuid).filter((x): x is string => !!x);
  const names = clean.map((r) => r.name.trim().toLowerCase());

  const [byUuid, byName] = await Promise.all([
    uuids.length
      ? supabase.from('companies').select('id, dealroom_uuid, name').in('dealroom_uuid', uuids)
      : Promise.resolve({ data: [] as { id: string; dealroom_uuid: string | null; name: string }[] }),
    supabase.from('companies').select('id, dealroom_uuid, name').in('name', clean.map((r) => r.name.trim())),
  ]);

  const uuidMap = new Map((byUuid.data ?? []).map((c) => [c.dealroom_uuid, c.id]));
  const nameMap = new Map((byName.data ?? []).map((c) => [c.name.toLowerCase(), c.id]));

  let inserted = 0;
  let updated = 0;
  const toInsert: CompanyInput[] = [];

  for (let i = 0; i < clean.length; i++) {
    const row = clean[i];
    const id = (row.dealroom_uuid && uuidMap.get(row.dealroom_uuid)) || nameMap.get(names[i]);
    if (id) {
      const patch = Object.fromEntries(
        Object.entries(row).filter(([, v]) => v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0))
      );
      const { error } = await supabase.from('companies').update(patch).eq('id', id);
      if (error) throw new Error(error.message);
      updated++;
    } else {
      toInsert.push(row);
    }
  }

  for (let i = 0; i < toInsert.length; i += 200) {
    const { error } = await supabase.from('companies').insert(toInsert.slice(i, i + 200));
    if (error) throw new Error(error.message);
    inserted += Math.min(200, toInsert.length - i);
  }

  return { inserted, updated };
}
