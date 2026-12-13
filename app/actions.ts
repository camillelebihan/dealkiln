'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireMember } from '@/lib/auth';
import { saveCompanies } from '@/lib/companies';
import { DealroomError, getCompany, listCompanies, searchCompanies, type DealroomSearchHit } from '@/lib/dealroom';
import { parseAmount, splitList } from '@/lib/format';
import { STAGES, type CompanyInput, type Stage } from '@/lib/types';

type Result<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

const text = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? '').trim();
  return v || null;
};
const amount = (f: FormData, k: string) => parseAmount(f.get(k));
const whole = (f: FormData, k: string) => {
  const n = parseInt(String(f.get(k) ?? ''), 10);
  return Number.isFinite(n) ? n : null;
};

function fail(e: unknown): { ok: false; error: string } {
  if (e instanceof DealroomError) return { ok: false, error: e.message };
  return { ok: false, error: e instanceof Error ? e.message : 'Something went wrong.' };
}

// ---------- Companies ----------

export async function createCompany(formData: FormData) {
  const { supabase, user } = await requireMember();
  const name = text(formData, 'name');
  if (!name) return;
  const { data, error } = await supabase
    .from('companies')
    .insert({
      name,
      website: text(formData, 'website'),
      hq_city: text(formData, 'hq_city'),
      hq_country: text(formData, 'hq_country'),
      sectors: splitList(formData.get('sectors')),
      neighborhood: text(formData, 'neighborhood'),
      universities: formData.getAll('universities').map(String).filter(Boolean),
      source: 'manual',
      created_by: user.email,
    })
    .select('id')
    .single();
  if (error) throw new Error(error.message);
  revalidatePath('/companies');
  redirect(`/companies/${data.id}`);
}

export async function updateCompany(id: string, formData: FormData) {
  const { supabase } = await requireMember();
  const { error } = await supabase
    .from('companies')
    .update({
      name: text(formData, 'name') ?? undefined,
      tagline: text(formData, 'tagline'),
      website: text(formData, 'website'),
      hq_city: text(formData, 'hq_city'),
      hq_country: text(formData, 'hq_country'),
      sectors: splitList(formData.get('sectors')),
      tags: splitList(formData.get('tags')),
      total_funding_usd: amount(formData, 'total_funding_usd'),
      valuation_usd: amount(formData, 'valuation_usd'),
      employees: whole(formData, 'employees'),
      founded_year: whole(formData, 'founded_year'),
      last_round: text(formData, 'last_round'),
      summary: text(formData, 'summary'),
      neighborhood: text(formData, 'neighborhood'),
      universities: formData.getAll('universities').map(String).filter(Boolean),
      is_unicorn: formData.get('is_unicorn') === 'on',
      description: text(formData, 'description'),
      revenue_usd: amount(formData, 'revenue_usd'),
      people: String(formData.get('people') ?? '')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => {
          const [name, ...role] = l.split(/\s+[—–-]\s+/);
          return { name: name.trim(), role: role.join(' - ').trim() || undefined };
        }),
    })
    .eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath(`/companies/${id}`);
  revalidatePath('/companies');
}

export async function toggleWatch(id: string, value: boolean) {
  const { supabase } = await requireMember();
  await supabase.from('companies').update({ watchlist: value }).eq('id', id);
  revalidatePath(`/companies/${id}`);
  revalidatePath('/companies');
}

export async function deleteCompany(id: string) {
  const { supabase } = await requireMember();
  await supabase.from('companies').delete().eq('id', id);
  revalidatePath('/companies');
  redirect('/companies');
}

export async function addNote(companyId: string, formData: FormData) {
  const { supabase, user } = await requireMember();
  const body = text(formData, 'body');
  if (!body) return;
  await supabase.from('company_notes').insert({ company_id: companyId, body, author: user.email });
  revalidatePath(`/companies/${companyId}`);
}

export async function deleteNote(companyId: string, noteId: string) {
  const { supabase } = await requireMember();
  await supabase.from('company_notes').delete().eq('id', noteId);
  revalidatePath(`/companies/${companyId}`);
}

// ---------- Pipeline ----------

export async function addDeal(companyId: string, formData: FormData) {
  const { supabase, user } = await requireMember();
  const stage = (text(formData, 'stage') ?? 'sourcing') as Stage;
  await supabase.from('deals').insert({
    company_id: companyId,
    stage: STAGES.includes(stage) ? stage : 'sourcing',
    round_type: text(formData, 'round_type'),
    ask_usd: amount(formData, 'ask_usd'),
    pre_money_usd: amount(formData, 'pre_money_usd'),
    lead_investor_id: text(formData, 'lead_investor_id'),
    owner: user.email,
  });
  revalidatePath(`/companies/${companyId}`);
  revalidatePath('/pipeline');
}

export async function moveDeal(id: string, stage: Stage): Promise<Result> {
  if (!STAGES.includes(stage)) return { ok: false, error: 'Unknown stage.' };
  const { supabase } = await requireMember();
  const { error } = await supabase.from('deals').update({ stage }).eq('id', id);
  if (error) return { ok: false, error: error.message };
  revalidatePath('/pipeline');
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function updateDeal(id: string, formData: FormData) {
  const { supabase } = await requireMember();
  const stage = text(formData, 'stage') as Stage;
  const { error } = await supabase
    .from('deals')
    .update({
      stage: STAGES.includes(stage) ? stage : undefined,
      round_type: text(formData, 'round_type'),
      ask_usd: amount(formData, 'ask_usd'),
      pre_money_usd: amount(formData, 'pre_money_usd'),
      thesis: text(formData, 'thesis'),
      risks: text(formData, 'risks'),
      owner: text(formData, 'owner'),
      next_step: text(formData, 'next_step'),
      due_date: text(formData, 'due_date'),
      lead_investor_id: text(formData, 'lead_investor_id'),
    })
    .eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/pipeline');
  revalidatePath(`/pipeline/${id}`);
  redirect('/pipeline');
}

export async function deleteDeal(id: string) {
  const { supabase } = await requireMember();
  await supabase.from('deals').delete().eq('id', id);
  revalidatePath('/pipeline');
  redirect('/pipeline');
}

// ---------- Funding rounds, metrics, investors ----------

export async function addRound(companyId: string, formData: FormData) {
  const { supabase } = await requireMember();
  const month = text(formData, 'round_date');
  await supabase.from('funding_rounds').insert({
    company_id: companyId,
    round_date: month ? (month.length === 7 ? `${month}-01` : month) : null,
    round_type: text(formData, 'round_type'),
    amount_usd: amount(formData, 'amount_usd'),
    valuation_usd: amount(formData, 'valuation_usd'),
    investors: splitList(formData.get('investors')),
  });
  revalidatePath(`/companies/${companyId}`);
}

export async function deleteRound(companyId: string, roundId: string) {
  const { supabase } = await requireMember();
  await supabase.from('funding_rounds').delete().eq('id', roundId);
  revalidatePath(`/companies/${companyId}`);
}

export async function saveMetric(companyId: string, formData: FormData) {
  const { supabase } = await requireMember();
  const year = whole(formData, 'year');
  if (!year) return;
  await supabase.from('company_metrics').upsert({
    company_id: companyId,
    year,
    valuation_usd: amount(formData, 'valuation_usd'),
    revenue_usd: amount(formData, 'revenue_usd'),
    employees: whole(formData, 'employees'),
  });
  revalidatePath(`/companies/${companyId}`);
}

export async function createInvestor(formData: FormData) {
  const { supabase } = await requireMember();
  const name = text(formData, 'name');
  if (!name) return;
  const { data, error } = await supabase
    .from('investors')
    .insert({
      name,
      kind: text(formData, 'kind') ?? 'VC',
      city: text(formData, 'city'),
      neighborhood: text(formData, 'neighborhood'),
      website: text(formData, 'website'),
      focus: splitList(formData.get('focus')),
      summary: text(formData, 'summary'),
    })
    .select('id')
    .single();
  if (error) throw new Error(error.message);
  revalidatePath('/investors');
  redirect(`/investors/${data.id}`);
}

export async function updateInvestor(id: string, formData: FormData) {
  const { supabase } = await requireMember();
  await supabase
    .from('investors')
    .update({
      name: text(formData, 'name') ?? undefined,
      kind: text(formData, 'kind') ?? undefined,
      city: text(formData, 'city'),
      neighborhood: text(formData, 'neighborhood'),
      website: text(formData, 'website'),
      focus: splitList(formData.get('focus')),
      summary: text(formData, 'summary'),
    })
    .eq('id', id);
  revalidatePath(`/investors/${id}`);
  revalidatePath('/investors');
}

export async function deleteInvestor(id: string) {
  const { supabase } = await requireMember();
  await supabase.from('investors').delete().eq('id', id);
  revalidatePath('/investors');
  redirect('/investors');
}

/** Link an investor to a company by name; creates the investor if it is new. */
export async function linkInvestor(companyId: string, formData: FormData) {
  const { supabase } = await requireMember();
  const name = text(formData, 'investor');
  if (!name) return;
  let { data: inv } = await supabase.from('investors').select('id').ilike('name', name).maybeSingle();
  if (!inv) {
    const created = await supabase.from('investors').insert({ name }).select('id').single();
    inv = created.data;
  }
  if (!inv) return;
  await supabase.from('company_investors').upsert({ company_id: companyId, investor_id: inv.id, stage: text(formData, 'stage') });
  revalidatePath(`/companies/${companyId}`);
  revalidatePath('/investors');
}

export async function unlinkInvestor(companyId: string, investorId: string) {
  const { supabase } = await requireMember();
  await supabase.from('company_investors').delete().eq('company_id', companyId).eq('investor_id', investorId);
  revalidatePath(`/companies/${companyId}`);
}

// ---------- Dealroom ----------

export async function dealroomSearch(q: string): Promise<Result<DealroomSearchHit[]>> {
  await requireMember();
  if (!q.trim()) return { ok: true, data: [] };
  try {
    return { ok: true, data: await searchCompanies(q.trim(), 10) };
  } catch (e) {
    return fail(e);
  }
}

export async function dealroomImport(uuid: string): Promise<Result<{ id: string }>> {
  const { supabase } = await requireMember();
  try {
    const company = await getCompany(uuid);
    await saveCompanies(supabase, [company]);
    const { data } = await supabase.from('companies').select('id').eq('dealroom_uuid', uuid).single();
    revalidatePath('/companies');
    return { ok: true, data: { id: data!.id } };
  } catch (e) {
    return fail(e);
  }
}

export async function dealroomSync(id: string): Promise<Result> {
  const { supabase } = await requireMember();
  const { data: c } = await supabase.from('companies').select('dealroom_uuid').eq('id', id).single();
  if (!c?.dealroom_uuid) return { ok: false, error: 'This company is not linked to Dealroom.' };
  try {
    const fresh = await getCompany(c.dealroom_uuid);
    await saveCompanies(supabase, [fresh]);
    revalidatePath(`/companies/${id}`);
    return { ok: true, message: 'Synced from Dealroom.' };
  } catch (e) {
    return fail(e);
  }
}

export async function dealroomBulk(filter: string, sort: string, limit: number): Promise<Result> {
  const { supabase } = await requireMember();
  try {
    const rows = await listCompanies({ filter, sort, limit });
    const { inserted, updated } = await saveCompanies(supabase, rows);
    revalidatePath('/companies');
    revalidatePath('/dashboard');
    return { ok: true, message: `${inserted} added, ${updated} updated from Dealroom.` };
  } catch (e) {
    return fail(e);
  }
}

// ---------- CSV ----------

export async function importRows(rows: CompanyInput[]): Promise<Result> {
  const { supabase } = await requireMember();
  try {
    const { inserted, updated } = await saveCompanies(
      supabase,
      rows.slice(0, 5000).map((r) => ({ ...r, source: r.dealroom_uuid ? 'dealroom' : 'csv' }))
    );
    revalidatePath('/companies');
    revalidatePath('/dashboard');
    return { ok: true, message: `${inserted} added, ${updated} updated.` };
  } catch (e) {
    return fail(e);
  }
}
