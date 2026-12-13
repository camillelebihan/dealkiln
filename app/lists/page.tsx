import Link from 'next/link';
import { requireMember } from '@/lib/auth';
import { placeFor } from '@/lib/boston';
import { date, money } from '@/lib/format';
import type { Company } from '@/lib/types';

export const dynamic = 'force-dynamic';

type Search = { sector?: string; hub?: string; sort?: string; unicorns?: string; since?: string };
type Row = Pick<Company, 'id' | 'name' | 'tagline' | 'logo_url' | 'hq_city' | 'neighborhood' | 'founded_year' | 'total_funding_usd' | 'valuation_usd' | 'is_unicorn' | 'sectors' | 'synced_at' | 'source' | 'tags'>;

const SORTS = {
  funding: { label: 'total funding', key: (r: Row) => r.total_funding_usd ?? -1 },
  valuation: { label: 'valuation', key: (r: Row) => r.valuation_usd ?? -1 },
  newest: { label: 'founding year, newest first', key: (r: Row) => r.founded_year ?? -1 },
} as const;

export default async function ListsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const { supabase } = await requireMember();
  const { data } = await supabase
    .from('companies')
    .select('id, name, tagline, logo_url, hq_city, neighborhood, founded_year, total_funding_usd, valuation_usd, is_unicorn, sectors, synced_at, source, tags');
  const all = ((data ?? []) as Row[]).filter((r) => placeFor(r.hq_city, r.neighborhood));

  const sectorCounts = new Map<string, number>();
  all.forEach((r) => r.sectors.forEach((s) => sectorCounts.set(s, (sectorCounts.get(s) ?? 0) + 1)));
  const sectors = [...sectorCounts.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s);
  const hubs = [...new Set(all.map((r) => r.hq_city).filter(Boolean) as string[])].sort();

  const sortKey = (sp.sort as keyof typeof SORTS) in SORTS ? (sp.sort as keyof typeof SORTS) : 'funding';
  const since = parseInt(sp.since ?? '', 10);
  const rows = all
    .filter((r) => !sp.sector || r.sectors.includes(sp.sector))
    .filter((r) => !sp.hub || r.hq_city === sp.hub)
    .filter((r) => sp.unicorns !== '1' || r.is_unicorn)
    .filter((r) => !since || (r.founded_year ?? 0) >= since)
    .sort((a, b) => SORTS[sortKey].key(b) - SORTS[sortKey].key(a))
    .slice(0, 50);

  const combined = rows.reduce((s, r) => s + (r.total_funding_usd ?? 0), 0);
  const unicorns = rows.filter((r) => r.is_unicorn).length;
  const hubTotals = new Map<string, number>();
  rows.forEach((r) => r.hq_city && hubTotals.set(r.hq_city, (hubTotals.get(r.hq_city) ?? 0) + 1));
  const topHubs = [...hubTotals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([h]) => h);
  const latest = rows.map((r) => r.synced_at).filter(Boolean).sort().pop() ?? null;

  const subject = `${sp.sector ? sp.sector.toLowerCase() + ' ' : ''}${sp.unicorns === '1' ? 'unicorns' : 'startups'}`;
  const where = sp.hub ?? 'Boston';
  const link = (patch: Partial<Search>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/lists?${p.toString()}`;
  };

  return (
    <main className="page">
      <section className="hero">
        <span className="label">02 — Top lists › {where}</span>
        <h1 className="h2" style={{ fontSize: 'clamp(44px, 7vw, 104px)' }}>
          {subject.charAt(0).toUpperCase() + subject.slice(1)}<br /><em style={{ fontWeight: 300 }}>in {where}</em>
        </h1>
        <p className="lede">
          {rows.length
            ? <>The top {rows.length} {where} {subject}, ranked by {SORTS[sortKey].label}. Together they have raised {money(combined)}{unicorns ? <>, and {unicorns} of them are unicorns</> : null}.{topHubs.length ? <> The strongest hubs are {topHubs.join(', ')}.</> : null}</>
            : 'No companies match this list yet.'}
        </p>
      </section>

      <section className="section">
        <div className="stats">
          <div className="stat"><b>{money(combined)}</b><span>combined funding</span></div>
          <div className="stat"><b>{topHubs[0] ?? '—'}</b><span>top hub</span></div>
          <div className="stat"><b>{rows.length}</b><span>companies shown</span></div>
          <div className="stat"><b>{unicorns}</b><span>unicorns</span></div>
        </div>

        <div className="row wrap" style={{ alignItems: 'center' }}>
          <Link className={`chip ${!sp.sector ? 'on' : ''}`} href={link({ sector: undefined })}>All sectors</Link>
          {sectors.slice(0, 10).map((s) => (
            <Link key={s} className={`chip ${sp.sector === s ? 'on' : ''}`} href={link({ sector: s })}>{s}</Link>
          ))}
        </div>
        <form className="row wrap" action="/lists">
          {sp.sector && <input type="hidden" name="sector" value={sp.sector} />}
          <label className="field">
            <span>Hub</span>
            <select name="hub" defaultValue={sp.hub ?? ''}>
              <option value="">All of Greater Boston</option>
              {hubs.map((h) => <option key={h}>{h}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Rank by</span>
            <select name="sort" defaultValue={sortKey}>
              <option value="funding">Total funding</option>
              <option value="valuation">Valuation</option>
              <option value="newest">Newest</option>
            </select>
          </label>
          <label className="field">
            <span>Founded since</span>
            <input name="since" inputMode="numeric" placeholder="2020" defaultValue={sp.since ?? ''} style={{ width: 120 }} />
          </label>
          <label className="checks" style={{ paddingBottom: 8 }}>
            <input type="checkbox" name="unicorns" value="1" defaultChecked={sp.unicorns === '1'} /> Unicorns only
          </label>
          <button className="btn">Update list</button>
        </form>

        <p className="label">
          Ranked by {SORTS[sortKey].label}{latest ? ` · Updated ${date(latest)}` : ''} · Source: company records in Dealkiln (Dealroom imports, CSV and team edits)
        </p>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th className="rank">#</th><th>Company</th><th className="num">Founded</th><th>HQ</th><th className="num">Funding</th></tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id}>
                  <td className="rank">{i + 1}</td>
                  <td>
                    <Link href={`/companies/${r.id}`} className="co">
                      {r.logo_url ? <img src={r.logo_url} alt="" className="logo" /> : <span className="logo">{r.name.slice(0, 1)}</span>}
                      <span>
                        <strong>{r.name}</strong>
                        {r.is_unicorn && <span className="badge solid">Unicorn</span>}
                        {r.tags.includes('fast growing') && <span className="badge">Fast growing</span>}
                        {r.tagline && <span className="desc">{r.tagline}</span>}
                      </span>
                    </Link>
                  </td>
                  <td className="num">{r.founded_year ?? '—'}</td>
                  <td>{[r.neighborhood, r.hq_city].filter(Boolean).join(', ') || '—'}</td>
                  <td className="num"><strong style={{ fontWeight: 500 }}>{money(r.total_funding_usd)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
