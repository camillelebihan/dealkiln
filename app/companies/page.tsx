import Link from 'next/link';
import { createCompany } from '@/app/actions';
import DealroomSearch from '@/components/DealroomSearch';
import WatchStar from '@/components/WatchStar';
import { requireMember } from '@/lib/auth';
import { int, money, place } from '@/lib/format';
import type { Company } from '@/lib/types';

export const dynamic = 'force-dynamic';

const PAGE = 50;
const SORTS: Record<string, { col: keyof Company; asc: boolean; label: string }> = {
  updated: { col: 'updated_at', asc: false, label: 'Recently updated' },
  funding: { col: 'total_funding_usd', asc: false, label: 'Most funded' },
  valuation: { col: 'valuation_usd', asc: false, label: 'Highest valuation' },
  name: { col: 'name', asc: true, label: 'Name A–Z' },
  founded: { col: 'founded_year', asc: false, label: 'Newest' },
};

type Search = { q?: string; sector?: string; country?: string; watch?: string; sort?: string; page?: string };

export default async function CompaniesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const { supabase } = await requireMember();
  const page = Math.max(1, parseInt(sp.page ?? '1', 10) || 1);
  const sort = SORTS[sp.sort ?? 'updated'] ?? SORTS.updated;

  let query = supabase.from('companies').select('*', { count: 'exact' });
  if (sp.q) query = query.or(`name.ilike.%${sp.q.replace(/[%,()]/g, '')}%,tagline.ilike.%${sp.q.replace(/[%,()]/g, '')}%`);
  if (sp.sector) query = query.contains('sectors', [sp.sector]);
  if (sp.country) query = query.eq('hq_country', sp.country);
  if (sp.watch === '1') query = query.eq('watchlist', true);
  const { data, count } = await query
    .order(sort.col, { ascending: sort.asc, nullsFirst: false })
    .range((page - 1) * PAGE, page * PAGE - 1);
  const companies = (data ?? []) as Company[];

  const { data: facets } = await supabase.from('companies').select('sectors, hq_country');
  const sectors = [...new Set((facets ?? []).flatMap((f) => f.sectors ?? []))].sort();
  const countries = [...new Set((facets ?? []).map((f) => f.hq_country).filter(Boolean) as string[])].sort();
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));

  const link = (patch: Partial<Search>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/companies?${p.toString()}`;
  };

  return (
    <main className="page">
      <section className="hero">
        <span className="label">01 — Database</span>
        <h1 className="display">Compa<em>nies</em></h1>
        <p className="lede">{count ?? 0} startups the team is tracking. Search, filter and open any profile to add notes or move it into the pipeline.</p>
      </section>

      <section className="section">
        <form className="row wrap" action="/companies">
          <label className="field grow" style={{ minWidth: 220 }}>
            <span>Search</span>
            <input name="q" defaultValue={sp.q} placeholder="Name or tagline" />
          </label>
          <label className="field">
            <span>Sector</span>
            <select name="sector" defaultValue={sp.sector ?? ''}>
              <option value="">All</option>
              {sectors.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Country</span>
            <select name="country" defaultValue={sp.country ?? ''}>
              <option value="">All</option>
              {countries.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Sort</span>
            <select name="sort" defaultValue={sp.sort ?? 'updated'}>
              {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
          </label>
          {sp.watch === '1' && <input type="hidden" name="watch" value="1" />}
          <button className="btn">Apply</button>
        </form>
        <div className="row wrap">
          <Link className={`chip ${sp.watch === '1' ? 'on' : ''}`} href={link({ watch: sp.watch === '1' ? undefined : '1', page: undefined })}>
            ★ Watchlist only
          </Link>
          {(sp.q || sp.sector || sp.country || sp.watch) && <Link className="chip" href="/companies">Clear filters</Link>}
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 44 }}><span className="label">Watch</span></th>
                <th>Company</th><th>Sectors</th><th>HQ</th>
                <th className="num">Founded</th><th className="num">Funding</th><th className="num">Valuation</th><th className="num">Team</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((c) => (
                <tr key={c.id}>
                  <td><WatchStar id={c.id} on={c.watchlist} name={c.name} /></td>
                  <td>
                    <Link href={`/companies/${c.id}`} className="co">
                      {c.logo_url ? <img src={c.logo_url} alt="" className="logo" /> : <span className="logo">{c.name.slice(0, 1)}</span>}
                      <span><strong>{c.name}</strong>{c.tagline && <><br /><span className="muted">{c.tagline}</span></>}</span>
                    </Link>
                  </td>
                  <td>{c.sectors.slice(0, 2).map((s) => <span key={s} className="tag">{s}</span>)}</td>
                  <td>{place(c.hq_city, c.hq_country)}</td>
                  <td className="num">{c.founded_year ?? '—'}</td>
                  <td className="num">{money(c.total_funding_usd)}</td>
                  <td className="num">{money(c.valuation_usd)}</td>
                  <td className="num">{int(c.employees)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!companies.length && <p className="muted" style={{ padding: '24px 0' }}>No companies here yet. Add one below or import from Dealroom.</p>}
        </div>

        {pages > 1 && (
          <div className="pager">
            {page > 1 ? <Link className="chip" href={link({ page: String(page - 1) })}>← Previous</Link> : <span />}
            <span className="label">Page {page} of {pages}</span>
            {page < pages ? <Link className="chip" href={link({ page: String(page + 1) })}>Next →</Link> : <span />}
          </div>
        )}
      </section>

      <section className="section split">
        <div className="stack">
          <h2 className="h3">Add from Dealroom</h2>
          <DealroomSearch />
        </div>
        <form action={createCompany} className="stack">
          <h2 className="h3">Add by hand</h2>
          <label className="field"><span>Name</span><input name="name" required /></label>
          <label className="field"><span>Website</span><input name="website" type="url" placeholder="https://" /></label>
          <div className="form-grid">
            <label className="field"><span>City</span><input name="hq_city" /></label>
            <label className="field"><span>Country</span><input name="hq_country" /></label>
          </div>
          <label className="field"><span>Sectors (comma separated)</span><input name="sectors" /></label>
          <button className="btn ghost">Create profile →</button>
        </form>
      </section>
    </main>
  );
}
