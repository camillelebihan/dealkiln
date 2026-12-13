import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="site-foot">
      <div className="site-foot-inner">
        <div className="stack" style={{ maxWidth: 320 }}>
          <strong style={{ fontSize: 18 }}>Dealkiln · Boston</strong>
          <span style={{ opacity: 0.8, lineHeight: 1.5 }}>Greater Boston&apos;s startups, investors and the team&apos;s deal flow in one place.</span>
        </div>
        <div className="cols">
          <div>
            <span className="label">Explore</span>
            <Link href="/companies">Companies</Link>
            <Link href="/lists">Top lists</Link>
            <Link href="/investors">Investors</Link>
          </div>
          <div>
            <span className="label">Work</span>
            <Link href="/pipeline">Pipeline</Link>
            <Link href="/dashboard">Ecosystem</Link>
            <Link href="/import">Import</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
