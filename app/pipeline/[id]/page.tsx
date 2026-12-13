import Link from 'next/link';
import { notFound } from 'next/navigation';
import { deleteDeal, updateDeal } from '@/app/actions';
import { requireMember } from '@/lib/auth';
import { date, money } from '@/lib/format';
import { STAGES, STAGE_LABEL, type DealWithCompany } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireMember();
  const { data } = await supabase
    .from('deals')
    .select('*, company:companies(id, name, logo_url, website, hq_city, hq_country, sectors), lead:investors(id, name)')
    .eq('id', id)
    .maybeSingle();
  if (!data) notFound();
  const d = data as DealWithCompany;
  const { data: investors } = await supabase.from('investors').select('id, name').order('name');
  const implied = d.ask_usd && d.pre_money_usd ? (d.ask_usd / (d.pre_money_usd + d.ask_usd)) * 100 : null;

  return (
    <main className="page">
      <section className="hero tone-evergreen">
        <Link href="/pipeline" className="label" style={{ textDecoration: 'none' }}>← 02 Pipeline</Link>
        <h1 className="h2">{d.company?.name ?? 'Deal'}<br /><em style={{ fontWeight: 300 }}>{d.round_type ?? STAGE_LABEL[d.stage]}</em></h1>
        <div className="facts">
          <div><span className="label">Stage</span><b>{STAGE_LABEL[d.stage]}</b></div>
          <div><span className="label">Ask</span><b>{money(d.ask_usd)}</b></div>
          <div><span className="label">Pre-money</span><b>{money(d.pre_money_usd)}</b></div>
          <div><span className="label">Dilution</span><b>{implied ? implied.toFixed(1) + '%' : '—'}</b></div>
          <div><span className="label">Lead</span><b>{d.lead ? <Link href={`/investors/${d.lead.id}`}>{d.lead.name}</Link> : '—'}</b></div>
          <div><span className="label">Updated</span><b>{date(d.updated_at)}</b></div>
        </div>
        {d.company && <Link className="chip" href={`/companies/${d.company.id}`} style={{ alignSelf: 'flex-start' }}>Open company profile →</Link>}
      </section>

      <form action={updateDeal.bind(null, d.id)} className="section">
        <div className="form-grid">
          <label className="field">
            <span>Stage</span>
            <select name="stage" defaultValue={d.stage}>
              {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
            </select>
          </label>
          <label className="field"><span>Round</span><input name="round_type" defaultValue={d.round_type ?? ''} /></label>
          <label className="field"><span>Ask</span><input name="ask_usd" defaultValue={d.ask_usd ?? ''} placeholder="2M" /></label>
          <label className="field"><span>Pre-money</span><input name="pre_money_usd" defaultValue={d.pre_money_usd ?? ''} placeholder="10M" /></label>
          <label className="field"><span>Owner</span><input name="owner" type="email" defaultValue={d.owner ?? ''} /></label>
          <label className="field"><span>Due</span><input name="due_date" type="date" defaultValue={d.due_date ?? ''} /></label>
          <label className="field">
            <span>Lead investor</span>
            <select name="lead_investor_id" defaultValue={d.lead_investor_id ?? ''}>
              <option value="">—</option>
              {(investors ?? []).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </label>
        </div>
        <label className="field"><span>Next step</span><input name="next_step" defaultValue={d.next_step ?? ''} placeholder="Call with CFO on Thursday" /></label>
        <label className="field"><span>Investment thesis</span><textarea name="thesis" defaultValue={d.thesis ?? ''} /></label>
        <label className="field"><span>Key risks</span><textarea name="risks" defaultValue={d.risks ?? ''} /></label>
        <button className="btn" style={{ alignSelf: 'flex-start' }}>Save deal</button>
      </form>

      <section className="section">
        <details>
          <summary>Remove from pipeline ↓</summary>
          <form action={deleteDeal.bind(null, d.id)} style={{ paddingTop: 8 }}>
            <button className="btn danger">Delete this deal</button>
          </form>
        </details>
      </section>
    </main>
  );
}
