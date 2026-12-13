import Link from 'next/link';
import { requireMember } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const { supabase } = await requireMember();
  const [companies, watch, deals, active, investors] = await Promise.all([
    supabase.from('companies').select('id', { count: 'exact', head: true }),
    supabase.from('companies').select('id', { count: 'exact', head: true }).eq('watchlist', true),
    supabase.from('deals').select('id', { count: 'exact', head: true }),
    supabase.from('deals').select('id', { count: 'exact', head: true }).in('stage', ['screening', 'analysis', 'ic']),
    supabase.from('investors').select('id', { count: 'exact', head: true }),
  ]);

  const items = [
    { n: '01', href: '/companies', t: 'Companies', c: `${companies.count ?? 0} profiles` },
    { n: '02', href: '/lists', t: 'Top lists', c: 'Ranked by funding' },
    { n: '03', href: '/investors', t: 'Investors', c: `${investors.count ?? 0} in Boston` },
    { n: '04', href: '/pipeline', t: 'Pipeline', c: `${deals.count ?? 0} deals` },
    { n: '05', href: '/dashboard', t: 'Ecosystem', c: 'Map, hubs, universities' },
    { n: '06', href: '/import', t: 'Import', c: 'Dealroom API · CSV' },
  ];

  return (
    <main className="page">
      <section className="hero tone-amaranth">
        <h1 className="display">
          Boston<br /><em>startup</em><br />room
        </h1>
        <div className="row wrap" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <p className="lede">Greater Boston&apos;s startups, from Kendall Square to the Seaport: who is building, who is funding them, and the deals moving through our pipeline.</p>
          <span className="mark" aria-hidden="true">✳</span>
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
