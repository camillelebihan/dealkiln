import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  addDeal, addNote, addRound, deleteCompany, deleteNote, deleteRound, linkInvestor, saveMetric, unlinkInvestor, updateCompany,
} from '@/app/actions';
import MiniBars from '@/components/MiniBars';
import SyncButton from '@/components/SyncButton';
import WatchStar from '@/components/WatchStar';
import { requireMember } from '@/lib/auth';
import { NEIGHBORHOODS, UNIVERSITIES } from '@/lib/boston';
import { date, int, money } from '@/lib/format';
import { STAGES, STAGE_LABEL, type Company, type Deal, type FundingRound, type Investor, type Metric, type Note } from '@/lib/types';
import Logo from '@/components/Logo';

export const dynamic = 'force-dynamic';

type Peer = Pick<Company, 'id' | 'name' | 'hq_city' | 'sectors' | 'total_funding_usd' | 'founded_year' | 'tagline' | 'website' | 'logo_url'>;

function monthYear(d: string | null) {
  if (!d) return 'Date unknown';
  return new Date(d).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await requireMember();
  const [{ data: company }, { data: notes }, { data: deals }, { data: rounds }, { data: metrics }, { data: links }, { data: investors }] =
    await Promise.all([
      supabase.from('companies').select('*').eq('id', id).maybeSingle(),
      supabase.from('company_notes').select('*').eq('company_id', id).order('created_at', { ascending: false }),
      supabase.from('deals').select('*').eq('company_id', id).order('created_at', { ascending: false }),
      supabase.from('funding_rounds').select('*').eq('company_id', id).order('round_date', { ascending: true, nullsFirst: true }),
      supabase.from('company_metrics').select('*').eq('company_id', id).order('year'),
      supabase.from('company_investors').select('stage, investor:investors(id, name, kind)').eq('company_id', id),
      supabase.from('investors').select('id, name').order('name'),
    ]);
  if (!company) notFound();
  const c = company as Company;
  const ms = (metrics ?? []) as Metric[];
  const rs = (rounds ?? []) as FundingRound[];
  const linked = (links ?? []) as unknown as { stage: string | null; investor: Pick<Investor, 'id' | 'name' | 'kind'> | null }[];

  // Peers: same sector (similar companies) and same hub (ecosystem).
  const [{ data: sameSector }, { data: sameHub }] = await Promise.all([
    c.sectors.length
      ? supabase.from('companies').select('id, name, hq_city, sectors, total_funding_usd, founded_year, tagline, website, logo_url').overlaps('sectors', c.sectors).neq('id', c.id).order('total_funding_usd', { ascending: false, nullsFirst: false }).limit(6)
      : Promise.resolve({ data: [] }),
    c.hq_city
      ? supabase.from('companies').select('id, name, hq_city, sectors, total_funding_usd, founded_year, tagline, website, logo_url').eq('hq_city', c.hq_city).neq('id', c.id).order('total_funding_usd', { ascending: false, nullsFirst: false }).limit(8)
      : Promise.resolve({ data: [] }),
  ]);
  const hubIds = ((sameHub ?? []) as Peer[]).map((p) => p.id).concat(c.id);
  const { data: hubLinks } = await supabase.from('company_investors').select('investor:investors(id, name)').in('company_id', hubIds);
  const hubInvestorCounts = new Map<string, { id: string; name: string; n: number }>();
  ((hubLinks ?? []) as unknown as { investor: { id: string; name: string } | null }[]).forEach(({ investor }) => {
    if (!investor) return;
    const e = hubInvestorCounts.get(investor.id) ?? { ...investor, n: 0 };
    e.n += 1;
    hubInvestorCounts.set(investor.id, e);
  });
  const hubInvestors = [...hubInvestorCounts.values()].sort((a, b) => b.n - a.n).slice(0, 10);

  const latest = ms[ms.length - 1];
  const prevYear = ms.length > 1 ? ms[ms.length - 2] : null;
  const change = (a?: number | null, b?: number | null) => (a && b ? `${a >= b ? '+' : '−'}${Math.round(Math.abs((a / b - 1) * 100))}%` : null);
  const valuation = latest?.valuation_usd ?? c.valuation_usd;
  const employees = latest?.employees ?? c.employees;

  const byStage = new Map<string, typeof linked>();
  linked.forEach((l) => {
    const k = l.stage || 'Stage not recorded';
    byStage.set(k, [...(byStage.get(k) ?? []), l]);
  });

  return (
    <main className="page">
      <section className="hero tone-blue">
        <div className="row" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="label">
            <Link href="/companies" style={{ textDecoration: 'none' }}>Profiles / Companies</Link> / {c.name}
          </span>
          <WatchStar id={c.id} on={c.watchlist} name={c.name} />
        </div>
        <span className="label">Company deep dive</span>
        <div className="row" style={{ alignItems: 'center', gap: 24 }}>
          <Logo name={c.name} logoUrl={c.logo_url} website={c.website} size="lg" />
          <h1 className="h2">
            {c.name}
            {c.is_unicorn && <span className="badge solid">Unicorn</span>}
          </h1>
        </div>
        <div className="stats">
          <div className="stat"><b>{money(valuation)}</b><span>valuation{latest?.valuation_usd ? ` ${latest.year}` : ''}</span></div>
          <div className="stat"><b>{money(c.total_funding_usd)}</b><span>raised in total</span></div>
          <div className="stat"><b>{int(employees)}</b><span>employees</span></div>
        </div>
        {(c.description || c.tagline) && <p className="lede">{c.description || c.tagline}</p>}
        {c.people.length > 0 && (
          <div className="people">
            {c.people.map((p) => (
              <div key={p.name}><strong>{p.name}</strong>{p.role && <span className="muted">{p.role}</span>}</div>
            ))}
          </div>
        )}
        <div className="row wrap" style={{ alignItems: 'center' }}>
          <span className="tag">{[c.neighborhood, c.hq_city, c.hq_country].filter(Boolean).join(', ') || 'HQ unknown'}</span>
          {c.founded_year && <span className="tag">Founded {c.founded_year}</span>}
          {c.sectors.map((s) => <Link key={s} className="tag" href={`/lists?sector=${encodeURIComponent(s)}`}>{s}</Link>)}
          {c.universities.map((u) => <Link key={u} className="tag" href={`/companies?uni=${encodeURIComponent(u)}`}>{u} spinout</Link>)}
          {c.hq_city && <Link className="chip" href={`/companies?city=${encodeURIComponent(c.hq_city)}`}>{c.hq_city} ecosystem ↗</Link>}
          {c.website && <a className="chip" href={c.website} target="_blank" rel="noreferrer">Website ↗</a>}
        </div>
      </section>

      <nav className="subnav" aria-label="Sections">
        <a href="#overview">Overview</a><a href="#funding">Funding</a><a href="#investors">Investors</a>
        <a href="#ecosystem">Ecosystem</a><a href="#similar">Similar companies</a><a href="#notes">Notes</a>
        <a href="#pipeline">Pipeline</a><a href="#edit">Edit</a>
      </nav>

      <section className="section" id="overview">
        <div className="charts">
          <div className="chart">
            <span className="label">Valuation {change(latest?.valuation_usd, prevYear?.valuation_usd) && `· ${change(latest?.valuation_usd, prevYear?.valuation_usd)} in a year`}</span>
            <MiniBars label="Valuation by year" fmt={money} data={ms.map((m) => ({ label: String(m.year), value: m.valuation_usd }))} />
          </div>
          <div className="chart">
            <span className="label">Revenue {change(latest?.revenue_usd, prevYear?.revenue_usd) && `· ${change(latest?.revenue_usd, prevYear?.revenue_usd)} in a year`}</span>
            <MiniBars label="Revenue by year" fmt={money} data={ms.map((m) => ({ label: String(m.year), value: m.revenue_usd }))} />
          </div>
          <div className="chart">
            <span className="label">Employees {change(latest?.employees, prevYear?.employees) && `· ${change(latest?.employees, prevYear?.employees)} in a year`}</span>
            <MiniBars label="Employees by year" fmt={(n) => int(n)} data={ms.map((m) => ({ label: String(m.year), value: m.employees }))} />
          </div>
        </div>
        <details>
          <summary>Add or update a year ↓</summary>
          <form action={saveMetric.bind(null, c.id)} className="row wrap" style={{ paddingTop: 8 }}>
            <label className="field"><span>Year</span><input name="year" inputMode="numeric" required placeholder="2026" style={{ width: 100 }} /></label>
            <label className="field"><span>Valuation</span><input name="valuation_usd" placeholder="1.2B" /></label>
            <label className="field"><span>Revenue</span><input name="revenue_usd" placeholder="40M" /></label>
            <label className="field"><span>Employees</span><input name="employees" inputMode="numeric" /></label>
            <button className="btn ghost">Save year</button>
          </form>
        </details>
      </section>

      <section className="section split" id="funding">
        <div className="stack">
          <h2 className="h3">Funding timeline</h2>
          {rs.length ? (
            <ul className="timeline">
              {rs.map((r) => (
                <li key={r.id}>
                  <span className="label">{monthYear(r.round_date)}</span>
                  <b>{money(r.amount_usd)} {r.round_type ?? 'round'}{r.valuation_usd ? ` · ${money(r.valuation_usd)} valuation` : ''}</b>
                  {r.investors.length > 0 && <span className="muted">{r.investors.join(', ')}</span>}
                  <form action={deleteRound.bind(null, c.id, r.id)}><button className="chip" style={{ minHeight: 30 }}>Remove</button></form>
                </li>
              ))}
            </ul>
          ) : <p className="muted">No rounds recorded yet.</p>}
        </div>
        <form action={addRound.bind(null, c.id)} className="stack">
          <h2 className="h3">Add a round</h2>
          <div className="form-grid">
            <label className="field"><span>Month</span><input name="round_date" type="month" /></label>
            <label className="field"><span>Type</span><input name="round_type" placeholder="Seed, Series A, late VC…" /></label>
            <label className="field"><span>Amount</span><input name="amount_usd" placeholder="25M" /></label>
            <label className="field"><span>Valuation</span><input name="valuation_usd" placeholder="optional" /></label>
          </div>
          <label className="field"><span>Investors (comma separated)</span><input name="investors" /></label>
          <button className="btn ghost" style={{ alignSelf: 'flex-start' }}>Add round</button>
        </form>
      </section>

      <section className="section" id="investors">
        <h2 className="h3">{linked.length} investors on the cap table</h2>
        {[...byStage.entries()].map(([stage, list]) => (
          <div key={stage} className="stage-group">
            <span className="label">{stage} · {list.length} investor{list.length === 1 ? '' : 's'}</span>
            <div className="chips">
              {list.map(({ investor }) => investor && (
                <span key={investor.id} className="inv">
                  <Link href={`/investors/${investor.id}`} style={{ textDecoration: 'none' }}>{investor.name}</Link>
                  <form action={unlinkInvestor.bind(null, c.id, investor.id)}><button aria-label={`Remove ${investor.name}`}>×</button></form>
                </span>
              ))}
            </div>
          </div>
        ))}
        <form action={linkInvestor.bind(null, c.id)} className="row wrap">
          <label className="field grow">
            <span>Investor</span>
            <input name="investor" list="investor-names" required placeholder="Start typing, or a new name" />
            <datalist id="investor-names">{(investors ?? []).map((i) => <option key={i.id} value={i.name} />)}</datalist>
          </label>
          <label className="field"><span>Stage they entered</span><input name="stage" placeholder="Seed, Series A, Series B and later…" /></label>
          <button className="btn ghost">Link investor</button>
        </form>
      </section>

      <section className="section" id="ecosystem">
        <h2 className="h3">{c.name} in the {c.hq_city ?? 'local'} ecosystem</h2>
        <div className="split">
          <div className="stack">
            <span className="label">Most funded nearby</span>
            <div className="cards">
              {((sameHub ?? []) as Peer[]).map((p) => (
                <Link key={p.id} href={`/companies/${p.id}`}>
                  <Logo name={p.name} logoUrl={p.logo_url} website={p.website} />
                  <strong>{p.name}</strong>
                  <span className="muted">{money(p.total_funding_usd)} raised{p.founded_year ? ` · founded ${p.founded_year}` : ''}</span>
                </Link>
              ))}
            </div>
            {!sameHub?.length && <p className="muted">No other companies saved in {c.hq_city ?? 'this hub'} yet.</p>}
          </div>
          <div className="stack">
            <span className="label">Investors active in {c.hq_city ?? 'this hub'}</span>
            {hubInvestors.length ? (
              <div className="bars">
                {hubInvestors.map((i) => (
                  <Link key={i.id} href={`/investors/${i.id}`} className="bar" style={{ textDecoration: 'none' }}>
                    <span>{i.name}</span>
                    <span className="track"><span className="fill" style={{ display: 'block', width: `${(i.n / hubInvestors[0].n) * 100}%` }} /></span>
                    <span className="v">{i.n} co.</span>
                  </Link>
                ))}
              </div>
            ) : <p className="muted">Link investors to companies to see who is active here.</p>}
          </div>
        </div>
      </section>

      <section className="section" id="similar">
        <h2 className="h3">Similar companies</h2>
        <div className="cards">
          {((sameSector ?? []) as Peer[]).map((p) => (
            <Link key={p.id} href={`/companies/${p.id}`}>
              <Logo name={p.name} logoUrl={p.logo_url} website={p.website} />
              <strong>{p.name}</strong>
              <span className="muted">{p.hq_city ?? '—'} · {p.tagline ?? p.sectors.join(', ')}</span>
            </Link>
          ))}
        </div>
        {!sameSector?.length && <p className="muted">Add sectors to find similar companies.</p>}
      </section>

      <section className="section split" id="notes">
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

        <div className="stack" id="pipeline">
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
              <label className="field">
                <span>Lead investor</span>
                <select name="lead_investor_id" defaultValue="">
                  <option value="">—</option>
                  {(investors ?? []).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
              </label>
            </div>
            <button className="btn ghost" style={{ alignSelf: 'flex-start' }}>Add to pipeline →</button>
          </form>
        </div>
      </section>

      <section className="section" id="edit">
        <div className="row wrap" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="muted">
            Source: {c.source === 'dealroom' ? 'Dealroom' : c.source === 'csv' ? 'CSV import' : 'added by hand'}
            {c.synced_at && ` · updated ${date(c.synced_at)}`}{c.created_by && ` · added by ${c.created_by}`}
          </span>
          {c.dealroom_uuid && <SyncButton id={c.id} />}
        </div>
        <details>
          <summary>Edit profile ↓</summary>
          <form action={updateCompany.bind(null, c.id)} className="stack" style={{ paddingTop: 16 }}>
            <div className="form-grid">
              <label className="field"><span>Name</span><input name="name" defaultValue={c.name} required /></label>
              <label className="field"><span>Website</span><input name="website" defaultValue={c.website ?? ''} /></label>
              <label className="field"><span>City</span><input name="hq_city" defaultValue={c.hq_city ?? ''} /></label>
              <label className="field">
                <span>Neighbourhood</span>
                <input name="neighborhood" list="hoods" defaultValue={c.neighborhood ?? ''} placeholder="Kendall Square, Seaport…" />
                <datalist id="hoods">{NEIGHBORHOODS.map((n) => <option key={n} value={n} />)}</datalist>
              </label>
              <label className="field"><span>Country</span><input name="hq_country" defaultValue={c.hq_country ?? ''} /></label>
              <label className="field"><span>Founded</span><input name="founded_year" inputMode="numeric" defaultValue={c.founded_year ?? ''} /></label>
              <label className="field"><span>Team size</span><input name="employees" inputMode="numeric" defaultValue={c.employees ?? ''} /></label>
              <label className="field"><span>Total funding</span><input name="total_funding_usd" defaultValue={c.total_funding_usd ?? ''} placeholder="12M" /></label>
              <label className="field"><span>Valuation</span><input name="valuation_usd" defaultValue={c.valuation_usd ?? ''} placeholder="80M" /></label>
              <label className="field"><span>Revenue</span><input name="revenue_usd" defaultValue={c.revenue_usd ?? ''} /></label>
              <label className="field"><span>Last round</span><input name="last_round" defaultValue={c.last_round ?? ''} /></label>
            </div>
            <label className="checks"><input type="checkbox" name="is_unicorn" defaultChecked={c.is_unicorn} /> Unicorn ($1B+ valuation)</label>
            <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
              <span>University links</span>
              <div className="checks">
                {UNIVERSITIES.map((u) => (
                  <label key={u}><input type="checkbox" name="universities" value={u} defaultChecked={c.universities.includes(u)} /> {u}</label>
                ))}
              </div>
            </fieldset>
            <label className="field"><span>Tagline</span><input name="tagline" defaultValue={c.tagline ?? ''} /></label>
            <label className="field"><span>Description</span><textarea name="description" defaultValue={c.description ?? ''} /></label>
            <label className="field"><span>Key people (one per line: Name — role)</span><textarea name="people" defaultValue={c.people.map((p) => (p.role ? `${p.name} — ${p.role}` : p.name)).join('\n')} /></label>
            <label className="field"><span>Sectors (comma separated)</span><input name="sectors" defaultValue={c.sectors.join(', ')} /></label>
            <label className="field"><span>Tags (comma separated)</span><input name="tags" defaultValue={c.tags.join(', ')} /></label>
            <label className="field"><span>Team summary</span><textarea name="summary" defaultValue={c.summary ?? ''} /></label>
            <button className="btn" style={{ alignSelf: 'flex-start' }}>Save changes</button>
          </form>
        </details>
        <details>
          <summary>Delete company ↓</summary>
          <form action={deleteCompany.bind(null, c.id)} className="stack" style={{ paddingTop: 8 }}>
            <p className="muted">Removes the profile, its notes, rounds and deals for the whole team. This cannot be undone.</p>
            <button className="btn danger" style={{ alignSelf: 'flex-start' }}>Delete {c.name}</button>
          </form>
        </details>
      </section>
    </main>
  );
}
