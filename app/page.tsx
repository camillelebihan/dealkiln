import Link from 'next/link';
import { requireMember } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const { supabase } = await requireMember();
  const [companies, watch, deals, active] = await Promise.all([
    supabase.from('companies').select('id', { count: 'exact', head: true }),
    supabase.from('companies').select('id', { count: 'exact', head: true }).eq('watchlist', true),
    supabase.from('deals').select('id', { count: 'exact', head: true }),
    supabase.from('deals').select('id', { count: 'exact', head: true }).in('stage', ['screening', 'analysis', 'ic']),
  ]);

  const items = [
    { n: '01', href: '/companies', t: 'Companies', c: `${companies.count ?? 0} profiles` },
    { n: '02', href: '/pipeline', t: 'Pipeline', c: `${deals.count ?? 0} deals` },
    { n: '03', href: '/dashboard', t: 'Dashboard', c: 'Sectors, cities, funding' },
    { n: '04', href: '/import', t: 'Import', c: 'Dealroom API · CSV' },
  ];

  return (
    <main className="page">
      <section className="hero">
        <h1 className="display">
          Startup<br /><em>intelligence</em><br />room
        </h1>
        <div className="row wrap" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <p className="lede">The team&apos;s shared record of startups, the deals moving through the pipeline, and what the data says about each ecosystem.</p>
          <span className="mark" aria-hidden="true">✳ ©</span>
        </div>
      </section>

      <section className="section">
        <div className="stats">
          <div className="stat"><b>{companies.count ?? 0}</b><span>companies tracked</span></div>
          <div className="stat"><b>{watch.count ?? 0}</b><span>on the watchlist</span></div>
          <div className="stat"><b>{active.count ?? 0}</b><span>deals in progress</span></div>
        </div>
      </section>

      <nav className="index" aria-label="Sections">
        {items.map((i) => (
          <Link key={i.href} href={i.href}>
            <span className="n">{i.n}</span>
            <span className="t">{i.t}</span>
            <span className="c">{i.c}</span>
          </Link>
        ))}
      </nav>
    </main>
  );
}
