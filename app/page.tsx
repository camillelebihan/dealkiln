import Link from 'next/link';
import Logo from '@/components/Logo';
import { requireMember } from '@/lib/auth';
import { placeFor } from '@/lib/boston';
import { date, money } from '@/lib/format';
import type { Company } from '@/lib/types';

export const dynamic = 'force-dynamic';

type Row = Pick<Company, 'id' | 'name' | 'website' | 'logo_url' | 'hq_city' | 'neighborhood' | 'total_funding_usd' | 'is_unicorn' | 'founded_year' | 'synced_at' | 'tagline'>;

const FAQ = [
  {
    q: 'Where does the data come from?',
    a: 'From three places: Dealroom (through the API or its CSV exports), CSV files from any other source, and edits the team makes by hand. Every profile says which one it came from and when it was last updated.',
  },
  {
    q: 'Which companies count as Boston?',
    a: 'Any company headquartered in Greater Boston: Boston and Cambridge plus towns such as Somerville, Watertown, Waltham, Lexington and Burlington. Neighbourhoods like Kendall Square and the Seaport can be set on each profile.',
  },
  {
    q: 'How do I add a company or a deal?',
    a: 'Search Dealroom or add it by hand on the Companies page, or upload a CSV on Import. From any profile, "Add to pipeline" creates a deal you can move from Sourcing to Committee.',
  },
  {
    q: 'Who can see and edit this?',
    a: 'Right now anyone with the link, because sign-in is off. Turning sign-in back on limits access to the emails on the team list.',
  },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default async function Home() {
  const { supabase } = await requireMember();
  const [{ data }, deals, investors] = await Promise.all([
    supabase.from('companies').select('id, name, website, logo_url, hq_city, neighborhood, total_funding_usd, is_unicorn, founded_year, synced_at, tagline'),
    supabase.from('deals').select('id', { count: 'exact', head: true }),
    supabase.from('investors').select('id', { count: 'exact', head: true }),
  ]);
  const rows = ((data ?? []) as Row[]).filter((r) => placeFor(r.hq_city, r.neighborhood));
  const byFunding = [...rows].sort((a, b) => (b.total_funding_usd ?? 0) - (a.total_funding_usd ?? 0));
  const total = rows.reduce((s, r) => s + (r.total_funding_usd ?? 0), 0);
  const unicorns = rows.filter((r) => r.is_unicorn).length;
  const latest = rows.map((r) => r.synced_at).filter(Boolean).sort().pop() ?? null;
  const newest = [...rows].filter((r) => r.founded_year).sort((a, b) => (b.founded_year ?? 0) - (a.founded_year ?? 0)).slice(0, 3);

  const hubMap = new Map<string, { n: number; f: number }>();
  rows.forEach((r) => {
    if (!r.hq_city) return;
    const e = hubMap.get(r.hq_city) ?? { n: 0, f: 0 };
    e.n += 1;
    e.f += r.total_funding_usd ?? 0;
    hubMap.set(r.hq_city, e);
  });
  const hubs = [...hubMap.entries()].sort((a, b) => b[1].f - a[1].f).slice(0, 4);

  return (
    <main className="lp">
      {/* Hero */}
      <section className="lp-hero">
        <div className="lp-hero-copy">
          <span className="pill">Boston edition{latest ? ` · data updated ${date(latest)}` : ''}</span>
          <h1>Every Boston startup, investor and deal in one room.</h1>
          <p className="lede">Rank Greater Boston&apos;s companies, open a deep dive on any of them, see who funds whom, and move the team&apos;s deals from first call to committee.</p>
          <div className="row wrap">
            <Link className="btn" href="/companies">Explore companies →</Link>
            <Link className="btn ghost" href="/lists">See top lists</Link>
          </div>
          <span className="muted">{rows.length} companies · {money(total)} raised · {unicorns} unicorns</span>
        </div>
        <div className="lp-hero-visual" aria-hidden="false">
          <div className="bands" aria-hidden="true" />
          <div className="float-card">
            <span className="label">Most funded in Boston</span>
            {byFunding.slice(0, 4).map((c, i) => (
              <Link key={c.id} href={`/companies/${c.id}`} className="float-row">
                <span className="rank">{i + 1}</span>
                <Logo name={c.name} logoUrl={c.logo_url} website={c.website} />
                <span className="grow"><strong>{c.name}</strong><span className="muted">{c.hq_city}</span></span>
                <b>{money(c.total_funding_usd)}</b>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Logos */}
      <section className="lp-logos">
        <span className="label">Tracking {rows.length} companies, including</span>
        <div className="logo-strip">
          {byFunding.slice(0, 10).map((c) => (
            <Link key={c.id} href={`/companies/${c.id}`} className="logo-chip" title={c.name}>
              <Logo name={c.name} logoUrl={c.logo_url} website={c.website} />
              <span>{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="lp-section">
        <div className="lp-head">
          <span className="label">What&apos;s inside</span>
          <h2>Built for how a Boston deal team works</h2>
        </div>
        <div className="features">
          <Link href="/lists" className="feature big tone-blue">
            <div className="stack">
              <span className="label">01 · Top lists</span>
              <h3>Ranked lists of Boston startups</h3>
              <p>Rank by funding, valuation or founding year, filter by sector, hub or unicorns, and see combined funding and the strongest hubs at a glance.</p>
              <span className="link">Open top lists →</span>
            </div>
            <div className="mini-list">
              {byFunding.slice(0, 5).map((c, i) => (
                <div key={c.id}><span className="rank">{i + 1}</span><span className="grow">{c.name}</span>{c.is_unicorn && <span className="badge solid">Unicorn</span>}<b>{money(c.total_funding_usd)}</b></div>
              ))}
            </div>
          </Link>
          <Link href={byFunding[0] ? `/companies/${byFunding[0].id}` : '/companies'} className="feature tone-orchid">
            <span className="label">02 · Deep dives</span>
            <h3>A full profile for every company</h3>
            <p>Valuation, revenue and headcount charts, funding timeline, cap table by stage, key people and similar companies.</p>
            <span className="link">See an example →</span>
          </Link>
          <Link href="/dashboard" className="feature tone-olive">
            <span className="label">03 · Ecosystem map</span>
            <h3>Where Boston builds</h3>
            <p>Hubs, neighbourhoods, sectors, university spinouts and the investors most active in each part of the city.</p>
            <span className="link">Open the map →</span>
          </Link>
        </div>
      </section>

      {/* Why */}
      <section className="lp-section">
        <div className="lp-head center">
          <span className="label">Why Dealkiln</span>
          <h2>Small team, whole ecosystem</h2>
        </div>
        <div className="why">
          <div><span className="why-icon tone-blue"><Icon d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" /></span><h3>Boston only</h3><p>Every company, hub and investor is local, down to Kendall Square and the Seaport.</p></div>
          <div><span className="why-icon tone-orchid"><Icon d="M4 6h16M4 12h16M4 18h10" /></span><h3>Sourced data</h3><p>Each profile shows where its figures come from and when they were last updated.</p></div>
          <div><span className="why-icon tone-olive"><Icon d="M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v5h-4z" /></span><h3>One shared pipeline</h3><p>Drag deals from Sourcing to Committee, with thesis, risks and next step on every card.</p></div>
          <div><span className="why-icon tone-amaranth"><Icon d="M7 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm10 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20a5 5 0 0 1 10 0M12 20a5 5 0 0 1 10 0" /></span><h3>Investors linked</h3><p>See who backs whom, which hubs they invest in, and which deals they lead.</p></div>
        </div>
      </section>

      {/* Live from the data */}
      <section className="lp-section">
        <div className="lp-head">
          <span className="label">Live from the data</span>
          <h2>Boston right now</h2>
        </div>
        <div className="live">
          {hubs.map(([name, v], i) => (
            <Link key={name} href={`/companies?city=${encodeURIComponent(name)}`} className={`live-card tone-${['blue', 'orchid', 'olive', 'petal'][i]}`}>
              <span className="label">Hub #{i + 1}</span>
              <b>{name}</b>
              <span>{money(v.f)} raised across {v.n} companies</span>
            </Link>
          ))}
          <div className="live-card tone-evergreen">
            <span className="label">Newest founded</span>
            {newest.map((c) => <span key={c.id}><b className="sm">{c.name}</b> · {c.founded_year}</span>)}
          </div>
          <div className="live-card tone-amaranth">
            <span className="label">In the room</span>
            <b>{investors.count ?? 0} investors</b>
            <span>{deals.count ?? 0} deals in the pipeline</span>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="lp-section faq-wrap">
        <div className="lp-head">
          <span className="label">FAQ</span>
          <h2>Questions, answered</h2>
        </div>
        <div className="faq">
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}<span aria-hidden="true">+</span></summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="lp-cta">
        <div className="stack">
          <h2>Start with this week&apos;s pipeline.</h2>
          <p className="lede">Add the companies you met, drag them through the stages and keep the whole team on the same page.</p>
          <div className="row wrap">
            <Link className="btn light" href="/pipeline">Open the pipeline →</Link>
            <Link className="btn ghost light" href="/import">Import a CSV</Link>
          </div>
        </div>
        <div className="bands small" aria-hidden="true" />
      </section>
    </main>
  );
}
