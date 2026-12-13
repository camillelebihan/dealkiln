import Link from 'next/link';
import { createInvestor } from '@/app/actions';
import { requireMember } from '@/lib/auth';
import { CITIES, INVESTOR_KINDS } from '@/lib/boston';
import { money } from '@/lib/format';
import type { Investor } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function InvestorsPage({ searchParams }: { searchParams: Promise<{ kind?: string; q?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireMember();
  let q = supabase.from('investors').select('*').order('name');
  if (sp.kind) q = q.eq('kind', sp.kind);
  if (sp.q) q = q.ilike('name', `%${sp.q.replace(/[%,()]/g, '')}%`);
  const [{ data }, { data: links }, { data: leads }] = await Promise.all([
    q,
    supabase.from('company_investors').select('investor_id, company:companies(total_funding_usd)'),
    supabase.from('deals').select('lead_investor_id').not('lead_investor_id', 'is', null),
  ]);
  const investors = (data ?? []) as Investor[];

  const portfolio = new Map<string, { n: number; funding: number }>();
  ((links ?? []) as unknown as { investor_id: string; company: { total_funding_usd: number | null } | null }[]).forEach((l) => {
    const e = portfolio.get(l.investor_id) ?? { n: 0, funding: 0 };
    e.n += 1;
    e.funding += l.company?.total_funding_usd ?? 0;
    portfolio.set(l.investor_id, e);
  });
  const led = new Map<string, number>();
  (leads ?? []).forEach((d) => d.lead_investor_id && led.set(d.lead_investor_id, (led.get(d.lead_investor_id) ?? 0) + 1));
  const ranked = [...investors].sort((a, b) => (portfolio.get(b.id)?.n ?? 0) - (portfolio.get(a.id)?.n ?? 0));

  return (
    <main className="page">
      <section className="hero tone-olive">
        <span className="label">03 — Capital</span>
        <h1 className="display">Inves<em>tors</em></h1>
        <p className="lede">Boston VCs, angels, corporates and accelerators, with the companies they back and the deals they lead in your pipeline.</p>
      </section>

      <section className="section">
        <div className="row wrap" style={{ alignItems: 'center' }}>
          <Link className={`chip ${!sp.kind ? 'on' : ''}`} href="/investors">All</Link>
          {INVESTOR_KINDS.map((k) => (
            <Link key={k} className={`chip ${sp.kind === k ? 'on' : ''}`} href={`/investors?kind=${k}`}>{k}</Link>
          ))}
          <form action="/investors" className="row" style={{ marginLeft: 'auto' }}>
            {sp.kind && <input type="hidden" name="kind" value={sp.kind} />}
            <label className="field"><span>Search</span><input name="q" defaultValue={sp.q} /></label>
          </form>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Investor</th><th>Type</th><th>Based in</th><th>Focus</th><th className="num">Portfolio</th><th className="num">Portfolio funding</th><th className="num">Deals led</th></tr>
            </thead>
            <tbody>
              {ranked.map((i) => (
                <tr key={i.id}>
                  <td><Link href={`/investors/${i.id}`} className="co"><span className="logo">{i.name.slice(0, 1)}</span><strong>{i.name}</strong></Link></td>
                  <td>{i.kind}</td>
                  <td>{[i.neighborhood, i.city].filter(Boolean).join(', ') || '—'}</td>
                  <td>{i.focus.slice(0, 3).map((f) => <span key={f} className="tag">{f}</span>)}</td>
                  <td className="num">{portfolio.get(i.id)?.n ?? 0}</td>
                  <td className="num">{money(portfolio.get(i.id)?.funding || null)}</td>
                  <td className="num">{led.get(i.id) ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!ranked.length && <p className="muted" style={{ padding: '24px 0' }}>No investors yet.</p>}
        </div>
      </section>

      <section className="section">
        <form action={createInvestor} className="stack">
          <h2 className="h3">Add an investor</h2>
          <div className="form-grid">
            <label className="field"><span>Name</span><input name="name" required /></label>
            <label className="field">
              <span>Type</span>
              <select name="kind" defaultValue="VC">{INVESTOR_KINDS.map((k) => <option key={k}>{k}</option>)}</select>
            </label>
            <label className="field">
              <span>City</span>
              <input name="city" list="cities" />
              <datalist id="cities">{CITIES.map((c) => <option key={c} value={c} />)}</datalist>
            </label>
            <label className="field"><span>Website</span><input name="website" type="url" placeholder="https://" /></label>
          </div>
          <label className="field"><span>Focus (comma separated)</span><input name="focus" placeholder="Biotech, Seed, Robotics" /></label>
          <button className="btn ghost" style={{ alignSelf: 'flex-start' }}>Create investor →</button>
        </form>
      </section>
    </main>
  );
}
