import Link from 'next/link';
import BostonMap, { type MapPoint } from '@/components/BostonMap';
import { requireMember } from '@/lib/auth';
import { placeFor } from '@/lib/boston';
import { int, money } from '@/lib/format';
import { STAGES, STAGE_LABEL, type Company, type Deal } from '@/lib/types';

export const dynamic = 'force-dynamic';

type Row = Pick<Company, 'id' | 'name' | 'sectors' | 'hq_city' | 'neighborhood' | 'universities' | 'total_funding_usd' | 'valuation_usd' | 'founded_year' | 'watchlist' | 'is_unicorn'>;
type Group = { name: string; count: number; funding: number };

function group(rows: Row[], key: (r: Row) => string[] | string | null, top = 10): Group[] {
  const map = new Map<string, Group>();
  for (const r of rows) {
    const k = key(r);
    for (const name of Array.isArray(k) ? k : k ? [k] : []) {
      const g = map.get(name) ?? { name, count: 0, funding: 0 };
      g.count += 1;
      g.funding += r.total_funding_usd ?? 0;
      map.set(name, g);
    }
  }
  return [...map.values()].sort((a, b) => b.funding - a.funding || b.count - a.count).slice(0, top);
}

function Bars({ items, value, fmt, href }: { items: Group[]; value: 'count' | 'funding'; fmt: (n: number) => string; href?: (name: string) => string }) {
  const max = Math.max(1, ...items.map((i) => i[value]));
  if (!items.length) return <p className="muted">No data yet.</p>;
  return (
    <div className="bars">
      {items.map((i) => {
        const inner = (
          <>
            <span>{i.name}</span>
            <span className="track"><span className="fill" style={{ display: 'block', width: `${(i[value] / max) * 100}%` }} /></span>
            <span className="v">{fmt(i[value])}</span>
          </>
        );
        return href
          ? <Link key={i.name} href={href(i.name)} className="bar" style={{ textDecoration: 'none' }}>{inner}</Link>
          : <div key={i.name} className="bar">{inner}</div>;
      })}
    </div>
  );
}

export default async function EcosystemPage({ searchParams }: { searchParams: Promise<{ scope?: string; map?: string }> }) {
  const { scope, map } = await searchParams;
  const { supabase } = await requireMember();
  let q = supabase.from('companies').select('id, name, sectors, hq_city, neighborhood, universities, total_funding_usd, valuation_usd, founded_year, watchlist, is_unicorn');
  if (scope === 'watch') q = q.eq('watchlist', true);
  const [{ data: companies }, { data: deals }, { data: links }] = await Promise.all([
    q,
    supabase.from('deals').select('stage, ask_usd'),
    supabase.from('company_investors').select('investor:investors(id, name), company:companies(total_funding_usd)'),
  ]);
  const rows = ((companies ?? []) as Row[]).filter((r) => placeFor(r.hq_city, r.neighborhood));
  const ds = (deals ?? []) as Pick<Deal, 'stage' | 'ask_usd'>[];

  const points = new Map<string, MapPoint>();
  rows.forEach((r) => {
    const p = placeFor(r.hq_city, r.neighborhood)!;
    const e = points.get(p.name) ?? { place: p, count: 0, funding: 0 };
    e.count += 1;
    e.funding += r.total_funding_usd ?? 0;
    points.set(p.name, e);
  });

  const totalFunding = rows.reduce((s, r) => s + (r.total_funding_usd ?? 0), 0);
  const unicorns = rows.filter((r) => r.is_unicorn).length;
  const hubs = group(rows, (r) => r.hq_city);
  const hoods = group(rows, (r) => r.neighborhood, 8);
  const sectors = group(rows, (r) => r.sectors);
  const unis = group(rows, (r) => r.universities, 12);
  const cohorts = group(rows, (r) => (r.founded_year ? `${Math.floor(r.founded_year / 5) * 5}–${Math.floor(r.founded_year / 5) * 5 + 4}` : null), 12)
    .sort((a, b) => a.name.localeCompare(b.name));

  const invMap = new Map<string, Group & { id: string }>();
  ((links ?? []) as unknown as { investor: { id: string; name: string } | null; company: { total_funding_usd: number | null } | null }[]).forEach((l) => {
    if (!l.investor) return;
    const e = invMap.get(l.investor.id) ?? { id: l.investor.id, name: l.investor.name, count: 0, funding: 0 };
    e.count += 1;
    e.funding += l.company?.total_funding_usd ?? 0;
    invMap.set(l.investor.id, e);
  });
  const investors = [...invMap.values()].sort((a, b) => b.count - a.count).slice(0, 10);
  const invId = new Map(investors.map((i) => [i.name, i.id]));

  const stageCounts = STAGES.map((s) => ({ s, n: ds.filter((d) => d.stage === s).length, ask: ds.filter((d) => d.stage === s).reduce((t, d) => t + (d.ask_usd ?? 0), 0) }));
  const maxStage = Math.max(1, ...stageCounts.map((x) => x.n));
  const metric = map === 'count' ? 'count' : 'funding';

  return (
    <main className="page">
      <section className="hero tone-blue">
        <span className="label">05 — Ecosystem</span>
        <h1 className="display">Boston<br /><em>ecosystem</em></h1>
        <div className="row wrap">
          <Link className={`chip ${scope !== 'watch' ? 'on' : ''}`} href="/dashboard">All companies</Link>
          <Link className={`chip ${scope === 'watch' ? 'on' : ''}`} href="/dashboard?scope=watch">★ Watchlist</Link>
        </div>
      </section>

      <section className="section">
        <div className="stats">
          <div className="stat"><b>{int(rows.length)}</b><span>companies in Greater Boston</span></div>
          <div className="stat"><b>{money(totalFunding)}</b><span>raised in total</span></div>
          <div className="stat"><b>{unicorns}</b><span>unicorns</span></div>
          <div className="stat"><b>{hubs[0]?.name ?? '—'}</b><span>top hub</span></div>
        </div>
      </section>

      <section className="section">
        <div className="row wrap" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="h3">01 Hubs map</h2>
          <div className="row">
            <Link className={`chip ${metric === 'funding' ? 'on' : ''}`} href={`/dashboard?${scope ? `scope=${scope}&` : ''}map=funding`}>By funding</Link>
            <Link className={`chip ${metric === 'count' ? 'on' : ''}`} href={`/dashboard?${scope ? `scope=${scope}&` : ''}map=count`}>By companies</Link>
          </div>
        </div>
        <BostonMap points={[...points.values()]} metric={metric} />
      </section>

      <section className="section split">
        <div className="stack"><h2 className="h3">02 Hubs by funding</h2><Bars items={hubs} value="funding" fmt={money} href={(n) => `/companies?city=${encodeURIComponent(n)}`} /></div>
        <div className="stack"><h2 className="h3">03 Neighbourhoods</h2><Bars items={hoods} value="count" fmt={(n) => int(n)} href={(n) => `/companies?hood=${encodeURIComponent(n)}`} /></div>
      </section>

      <section className="section split">
        <div className="stack"><h2 className="h3">04 Sectors by funding</h2><Bars items={sectors} value="funding" fmt={money} href={(n) => `/lists?sector=${encodeURIComponent(n)}`} /></div>
        <div className="stack"><h2 className="h3">05 University spinouts</h2><Bars items={unis} value="count" fmt={(n) => int(n)} href={(n) => `/companies?uni=${encodeURIComponent(n)}`} /></div>
      </section>

      <section className="section split">
        <div className="stack"><h2 className="h3">06 Most active investors</h2><Bars items={investors} value="count" fmt={(n) => `${n} co.`} href={(n) => `/investors/${invId.get(n)}`} /></div>
        <div className="stack"><h2 className="h3">07 Founding cohorts</h2><Bars items={cohorts} value="count" fmt={(n) => int(n)} /></div>
      </section>

      <section className="section">
        <h2 className="h3">08 Pipeline funnel</h2>
        <div className="funnel">
          {stageCounts.map(({ s, n, ask }) => (
            <div key={s} style={{ width: `${Math.max(18, (n / maxStage) * 100)}%` }}>
              <span>{STAGE_LABEL[s]}</span><span>{n} · {money(ask)}</span>
            </div>
          ))}
        </div>
        <p className="muted">Covers companies headquartered in Greater Boston, from the records saved in Dealkiln.</p>
      </section>
    </main>
  );
}
