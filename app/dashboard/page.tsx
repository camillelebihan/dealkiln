import Link from 'next/link';
import { requireMember } from '@/lib/auth';
import { int, money } from '@/lib/format';
import { STAGES, STAGE_LABEL, type Company, type Deal } from '@/lib/types';

export const dynamic = 'force-dynamic';

type Row = Pick<Company, 'sectors' | 'hq_city' | 'hq_country' | 'total_funding_usd' | 'valuation_usd' | 'founded_year' | 'watchlist'>;

function group(rows: Row[], key: (r: Row) => string[] | string | null, top = 10) {
  const map = new Map<string, { count: number; funding: number }>();
  for (const r of rows) {
    const k = key(r);
    const keys = Array.isArray(k) ? k : k ? [k] : [];
    for (const name of keys) {
      const g = map.get(name) ?? { count: 0, funding: 0 };
      g.count += 1;
      g.funding += r.total_funding_usd ?? 0;
      map.set(name, g);
    }
  }
  return [...map.entries()].map(([name, g]) => ({ name, ...g })).sort((a, b) => b.funding - a.funding || b.count - a.count).slice(0, top);
}

function Bars({ items, value, fmt }: { items: { name: string; count: number; funding: number }[]; value: 'count' | 'funding'; fmt: (n: number) => string }) {
  const max = Math.max(1, ...items.map((i) => i[value]));
  if (!items.length) return <p className="muted">No data yet.</p>;
  return (
    <div className="bars">
      {items.map((i) => (
        <div key={i.name} className="bar">
          <span>{i.name}</span>
          <span className="track"><span className="fill" style={{ display: 'block', width: `${(i[value] / max) * 100}%` }} /></span>
          <span className="v">{fmt(i[value])}</span>
        </div>
      ))}
    </div>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ scope?: string }> }) {
  const { scope } = await searchParams;
  const { supabase } = await requireMember();
  let q = supabase.from('companies').select('sectors, hq_city, hq_country, total_funding_usd, valuation_usd, founded_year, watchlist');
  if (scope === 'watch') q = q.eq('watchlist', true);
  const [{ data: companies }, { data: deals }] = await Promise.all([
    q,
    supabase.from('deals').select('stage, ask_usd'),
  ]);
  const rows = (companies ?? []) as Row[];
  const ds = (deals ?? []) as Pick<Deal, 'stage' | 'ask_usd'>[];

  const totalFunding = rows.reduce((s, r) => s + (r.total_funding_usd ?? 0), 0);
  const unicorns = rows.filter((r) => (r.valuation_usd ?? 0) >= 1e9).length;
  const sectors = group(rows, (r) => r.sectors);
  const countries = group(rows, (r) => r.hq_country);
  const cities = group(rows, (r) => r.hq_city, 8);
  const cohorts = group(rows, (r) => (r.founded_year ? `${Math.floor(r.founded_year / 5) * 5}–${Math.floor(r.founded_year / 5) * 5 + 4}` : null), 12)
    .sort((a, b) => a.name.localeCompare(b.name));
  const stageCounts = STAGES.map((s) => ({ s, n: ds.filter((d) => d.stage === s).length, ask: ds.filter((d) => d.stage === s).reduce((t, d) => t + (d.ask_usd ?? 0), 0) }));
  const maxStage = Math.max(1, ...stageCounts.map((x) => x.n));

  return (
    <main className="page">
      <section className="hero">
        <span className="label">03 — Ecosystem</span>
        <h1 className="display">Dash<em>board</em></h1>
        <div className="row wrap">
          <Link className={`chip ${scope !== 'watch' ? 'on' : ''}`} href="/dashboard">All companies</Link>
          <Link className={`chip ${scope === 'watch' ? 'on' : ''}`} href="/dashboard?scope=watch">★ Watchlist</Link>
        </div>
      </section>

      <section className="section">
        <div className="stats">
          <div className="stat"><b>{int(rows.length)}</b><span>companies in view</span></div>
          <div className="stat"><b>{money(totalFunding)}</b><span>raised in total</span></div>
          <div className="stat"><b>{unicorns}</b><span>valued $1B or more</span></div>
          <div className="stat"><b>{ds.length}</b><span>deals in the pipeline</span></div>
        </div>
      </section>

      <section className="section split">
        <div className="stack"><h2 className="h3">01 Sectors by funding raised</h2><Bars items={sectors} value="funding" fmt={money} /></div>
        <div className="stack"><h2 className="h3">02 Countries</h2><Bars items={countries} value="count" fmt={(n) => int(n)} /></div>
      </section>

      <section className="section split">
        <div className="stack"><h2 className="h3">03 Founding cohorts</h2><Bars items={cohorts} value="count" fmt={(n) => int(n)} /></div>
        <div className="stack"><h2 className="h3">04 Cities by funding</h2><Bars items={cities} value="funding" fmt={money} /></div>
      </section>

      <section className="section">
        <h2 className="h3">05 Pipeline funnel</h2>
        <div className="funnel">
          {stageCounts.map(({ s, n, ask }) => (
            <div key={s} style={{ width: `${Math.max(18, (n / maxStage) * 100)}%` }}>
              <span>{STAGE_LABEL[s]}</span><span>{n} · {money(ask)}</span>
            </div>
          ))}
        </div>
        <p className="muted">Figures come from the companies and deals saved in Dealkiln: Dealroom syncs, CSV imports and team edits.</p>
      </section>
    </main>
  );
}
