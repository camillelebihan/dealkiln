import Link from 'next/link';
import { notFound } from 'next/navigation';
import { addDeal, addNote, deleteCompany, deleteNote, updateCompany } from '@/app/actions';
import SyncButton from '@/components/SyncButton';
import WatchStar from '@/components/WatchStar';
import { requireMember } from '@/lib/auth';
import { date, int, money, place } from '@/lib/format';
import { STAGES, STAGE_LABEL, type Company, type Deal, type Note } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await requireMember();
  const [{ data: company }, { data: notes }, { data: deals }] = await Promise.all([
    supabase.from('companies').select('*').eq('id', id).maybeSingle(),
    supabase.from('company_notes').select('*').eq('company_id', id).order('created_at', { ascending: false }),
    supabase.from('deals').select('*').eq('company_id', id).order('created_at', { ascending: false }),
  ]);
  if (!company) notFound();
  const c = company as Company;

  return (
    <main className="page">
      <section className="hero">
        <div className="row" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Link href="/companies" className="label" style={{ textDecoration: 'none' }}>← 01 Companies</Link>
          <WatchStar id={c.id} on={c.watchlist} name={c.name} />
        </div>
        <div className="row" style={{ alignItems: 'center', gap: 24 }}>
          {c.logo_url ? <img src={c.logo_url} alt="" className="logo lg" /> : <span className="logo lg">{c.name.slice(0, 1)}</span>}
          <h1 className="h2">{c.name}</h1>
        </div>
        {c.tagline && <p className="lede">{c.tagline}</p>}
        <div className="row wrap" style={{ alignItems: 'center' }}>
          {c.website && <a className="chip" href={c.website} target="_blank" rel="noreferrer">Website ↗</a>}
          {c.sectors.map((s) => <Link key={s} className="tag" href={`/companies?sector=${encodeURIComponent(s)}`}>{s}</Link>)}
          {c.tags.map((t) => <span key={t} className="tag">#{t}</span>)}
        </div>
      </section>

      <section className="section">
        <div className="facts">
          <div><span className="label">HQ</span><b>{place(c.hq_city, c.hq_country)}</b></div>
          <div><span className="label">Founded</span><b>{c.founded_year ?? '—'}</b></div>
          <div><span className="label">Total funding</span><b>{money(c.total_funding_usd)}</b></div>
          <div><span className="label">Valuation</span><b>{money(c.valuation_usd)}</b></div>
          <div><span className="label">Team</span><b>{int(c.employees)}</b></div>
          <div><span className="label">Last round</span><b>{c.last_round ?? '—'}</b></div>
        </div>
        <div className="row wrap" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="muted">
            Source: {c.source === 'dealroom' ? 'Dealroom API' : c.source === 'csv' ? 'CSV import' : 'added by hand'}
            {c.synced_at && ` · synced ${date(c.synced_at)}`} · added by {c.created_by ?? 'unknown'}
          </span>
          {c.dealroom_uuid && <SyncButton id={c.id} />}
        </div>
      </section>

      <section className="section split">
        <div className="stack">
          <h2 className="h3">Team notes</h2>
          {c.summary && <p className="lede">{c.summary}</p>}
          <form action={addNote.bind(null, c.id)} className="stack">
            <label className="field"><span>New note</span><textarea name="body" required placeholder="Call notes, thesis, red flags…" /></label>
            <button className="btn" style={{ alignSelf: 'flex-start' }}>Post note</button>
          </form>
          <ul className="notes">
            {((notes ?? []) as Note[]).map((n) => (
              <li key={n.id}>
                <span className="label">{n.author} · {date(n.created_at)}</span>
                <p>{n.body}</p>
                {n.author === user.email && (
                  <form action={deleteNote.bind(null, c.id, n.id)}><button className="chip">Delete</button></form>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="stack">
          <h2 className="h3">Pipeline</h2>
          {((deals ?? []) as Deal[]).map((d) => (
            <Link key={d.id} href={`/pipeline/${d.id}`} className="card">
              <span className="label">{STAGE_LABEL[d.stage]}</span>
              <strong>{d.round_type ?? 'Deal'} · {money(d.ask_usd)}</strong>
              <span className="meta"><span>{d.owner}</span><span>{date(d.updated_at)}</span></span>
            </Link>
          ))}
          <form action={addDeal.bind(null, c.id)} className="stack">
            <div className="form-grid">
              <label className="field"><span>Round</span><input name="round_type" placeholder="Seed, Series A…" /></label>
              <label className="field"><span>Ask</span><input name="ask_usd" placeholder="2M" /></label>
              <label className="field"><span>Pre-money</span><input name="pre_money_usd" placeholder="10M" /></label>
              <label className="field">
                <span>Stage</span>
                <select name="stage" defaultValue="sourcing">
                  {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
                </select>
              </label>
            </div>
            <button className="btn ghost" style={{ alignSelf: 'flex-start' }}>Add to pipeline →</button>
          </form>
        </div>
      </section>

      <section className="section">
        <details>
          <summary>Edit profile ↓</summary>
          <form action={updateCompany.bind(null, c.id)} className="stack" style={{ paddingTop: 16 }}>
            <div className="form-grid">
              <label className="field"><span>Name</span><input name="name" defaultValue={c.name} required /></label>
              <label className="field"><span>Website</span><input name="website" defaultValue={c.website ?? ''} /></label>
              <label className="field"><span>City</span><input name="hq_city" defaultValue={c.hq_city ?? ''} /></label>
              <label className="field"><span>Country</span><input name="hq_country" defaultValue={c.hq_country ?? ''} /></label>
              <label className="field"><span>Founded</span><input name="founded_year" inputMode="numeric" defaultValue={c.founded_year ?? ''} /></label>
              <label className="field"><span>Team size</span><input name="employees" inputMode="numeric" defaultValue={c.employees ?? ''} /></label>
              <label className="field"><span>Total funding</span><input name="total_funding_usd" defaultValue={c.total_funding_usd ?? ''} placeholder="12M" /></label>
              <label className="field"><span>Valuation</span><input name="valuation_usd" defaultValue={c.valuation_usd ?? ''} placeholder="80M" /></label>
              <label className="field"><span>Last round</span><input name="last_round" defaultValue={c.last_round ?? ''} /></label>
            </div>
            <label className="field"><span>Tagline</span><input name="tagline" defaultValue={c.tagline ?? ''} /></label>
            <label className="field"><span>Sectors (comma separated)</span><input name="sectors" defaultValue={c.sectors.join(', ')} /></label>
            <label className="field"><span>Tags (comma separated)</span><input name="tags" defaultValue={c.tags.join(', ')} /></label>
            <label className="field"><span>One-line summary</span><textarea name="summary" defaultValue={c.summary ?? ''} /></label>
            <button className="btn" style={{ alignSelf: 'flex-start' }}>Save changes</button>
          </form>
        </details>
        <details>
          <summary>Delete company ↓</summary>
          <form action={deleteCompany.bind(null, c.id)} className="stack" style={{ paddingTop: 8 }}>
            <p className="muted">Removes the profile, its notes and its deals for the whole team. This cannot be undone.</p>
            <button className="btn danger" style={{ alignSelf: 'flex-start' }}>Delete {c.name}</button>
          </form>
        </details>
      </section>
    </main>
  );
}
