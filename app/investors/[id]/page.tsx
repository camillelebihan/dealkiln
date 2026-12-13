import Link from 'next/link';
import { notFound } from 'next/navigation';
import { deleteInvestor, updateInvestor } from '@/app/actions';
import { requireMember } from '@/lib/auth';
import { CITIES, INVESTOR_KINDS, NEIGHBORHOODS } from '@/lib/boston';
import { money } from '@/lib/format';
import { STAGE_LABEL, type Company, type Deal, type Investor } from '@/lib/types';
import Logo from '@/components/Logo';

export const dynamic = 'force-dynamic';

type Holding = { stage: string | null; company: Pick<Company, 'id' | 'name' | 'hq_city' | 'total_funding_usd' | 'sectors' | 'is_unicorn' | 'website' | 'logo_url'> | null };

export default async function InvestorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireMember();
  const [{ data: inv }, { data: holdings }, { data: deals }] = await Promise.all([
    supabase.from('investors').select('*').eq('id', id).maybeSingle(),
    supabase.from('company_investors').select('stage, company:companies(id, name, hq_city, total_funding_usd, sectors, is_unicorn, website, logo_url)').eq('investor_id', id),
    supabase.from('deals').select('*, company:companies(id, name)').eq('lead_investor_id', id),
  ]);
  if (!inv) notFound();
  const i = inv as Investor;
  const hs = ((holdings ?? []) as unknown as Holding[]).filter((h) => h.company).sort((a, b) => (b.company!.total_funding_usd ?? 0) - (a.company!.total_funding_usd ?? 0));
  const ds = (deals ?? []) as (Deal & { company: { id: string; name: string } | null })[];
  const unicorns = hs.filter((h) => h.company!.is_unicorn).length;
  const hubs = new Map<string, number>();
  hs.forEach((h) => h.company!.hq_city && hubs.set(h.company!.hq_city, (hubs.get(h.company!.hq_city) ?? 0) + 1));

  return (
    <main className="page">
      <section className="hero tone-olive">
        <Link href="/investors" className="label" style={{ textDecoration: 'none' }}>← 03 Investors</Link>
        <h1 className="h2">{i.name}<br /><em style={{ fontWeight: 300 }}>{i.kind}{i.city ? ` · ${i.city}` : ''}</em></h1>
        {i.summary && <p className="lede">{i.summary}</p>}
        <div className="row wrap">
          {i.focus.map((f) => <span key={f} className="tag">{f}</span>)}
          {i.website && <a className="chip" href={i.website} target="_blank" rel="noreferrer">Website ↗</a>}
        </div>
        <div className="stats">
          <div className="stat"><b>{hs.length}</b><span>portfolio companies</span></div>
          <div className="stat"><b>{unicorns}</b><span>unicorns</span></div>
          <div className="stat"><b>{ds.length}</b><span>deals led in pipeline</span></div>
        </div>
      </section>

      <section className="section split">
        <div className="stack">
          <h2 className="h3">Portfolio in Dealkiln</h2>
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 520 }}>
              <thead><tr><th>Company</th><th>Entered at</th><th>HQ</th><th className="num">Raised</th></tr></thead>
              <tbody>
                {hs.map((h) => (
                  <tr key={h.company!.id}>
                    <td><Link href={`/companies/${h.company!.id}`} className="co"><Logo name={h.company!.name} logoUrl={h.company!.logo_url} website={h.company!.website} /><strong>{h.company!.name}</strong></Link>{h.company!.is_unicorn && <span className="badge solid">Unicorn</span>}</td>
                    <td>{h.stage ?? '—'}</td>
                    <td>{h.company!.hq_city ?? '—'}</td>
                    <td className="num">{money(h.company!.total_funding_usd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!hs.length && <p className="muted" style={{ padding: '16px 0' }}>Link this investor from a company profile.</p>}
          </div>
        </div>
        <div className="stack">
          <h2 className="h3">Hubs</h2>
          <div className="bars">
            {[...hubs.entries()].sort((a, b) => b[1] - a[1]).map(([h, n]) => (
              <div key={h} className="bar"><span>{h}</span><span className="track"><span className="fill" style={{ display: 'block', width: `${(n / Math.max(...hubs.values())) * 100}%` }} /></span><span className="v">{n}</span></div>
            ))}
          </div>
          <h2 className="h3">Deals led</h2>
          {ds.map((d) => (
            <Link key={d.id} href={`/pipeline/${d.id}`} className="card">
              <span className="label">{STAGE_LABEL[d.stage]}</span>
              <strong>{d.company?.name ?? 'Deal'} · {money(d.ask_usd)}</strong>
            </Link>
          ))}
          {!ds.length && <p className="muted">None yet. Set a lead investor on a deal.</p>}
        </div>
      </section>

      <section className="section">
        <details>
          <summary>Edit investor ↓</summary>
          <form action={updateInvestor.bind(null, i.id)} className="stack" style={{ paddingTop: 16 }}>
            <div className="form-grid">
              <label className="field"><span>Name</span><input name="name" defaultValue={i.name} required /></label>
              <label className="field"><span>Type</span><select name="kind" defaultValue={i.kind}>{INVESTOR_KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
              <label className="field"><span>City</span><input name="city" list="cities" defaultValue={i.city ?? ''} /><datalist id="cities">{CITIES.map((c) => <option key={c} value={c} />)}</datalist></label>
              <label className="field"><span>Neighbourhood</span><input name="neighborhood" list="hoods" defaultValue={i.neighborhood ?? ''} /><datalist id="hoods">{NEIGHBORHOODS.map((n) => <option key={n} value={n} />)}</datalist></label>
              <label className="field"><span>Website</span><input name="website" defaultValue={i.website ?? ''} /></label>
            </div>
            <label className="field"><span>Focus (comma separated)</span><input name="focus" defaultValue={i.focus.join(', ')} /></label>
            <label className="field"><span>Summary</span><textarea name="summary" defaultValue={i.summary ?? ''} /></label>
            <button className="btn" style={{ alignSelf: 'flex-start' }}>Save</button>
          </form>
        </details>
        <details>
          <summary>Delete investor ↓</summary>
          <form action={deleteInvestor.bind(null, i.id)} style={{ paddingTop: 8 }}><button className="btn danger">Delete {i.name}</button></form>
        </details>
      </section>
    </main>
  );
}
