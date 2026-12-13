'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { signOut } from '@/app/login/actions';

export const SECTIONS = [
  { n: '01', href: '/companies', label: 'Companies' },
  { n: '02', href: '/lists', label: 'Top lists' },
  { n: '03', href: '/investors', label: 'Investors' },
  { n: '04', href: '/pipeline', label: 'Pipeline' },
  { n: '05', href: '/dashboard', label: 'Ecosystem' },
  { n: '06', href: '/import', label: 'Import' },
];

function Mark() {
  return (
    <svg viewBox="0 0 44 22" aria-hidden="true">
      <circle cx="11" cy="11" r="10" fill="currentColor" />
      <circle cx="33" cy="11" r="9.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export default function Header({ signInRequired }: { signInRequired: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (path.startsWith('/login')) return null;

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <Link href="/" className="logo-mark"><Mark />Dealkiln <span className="edition">Boston</span></Link>
          <nav className="crumbs" aria-label="Sections">
            {SECTIONS.map((s) => (
              <Link key={s.href} href={s.href} aria-current={path.startsWith(s.href) ? 'page' : undefined}>
                {s.label}
              </Link>
            ))}
          </nav>
          <div className="header-cta">
            <Link className="btn small" href="/companies#add">Add a company</Link>
            <button className="burger" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
              <span /><span />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <>
          <button className="menu-scrim" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="menu" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="menu-top">
              <Link href="/" className="logo-mark"><Mark />Dealkiln</Link>
              <button className="menu-close" aria-label="Close menu" onClick={() => setOpen(false)}>×</button>
            </div>
            <nav>
              {SECTIONS.map((s) => (
                <Link key={s.href} href={s.href} aria-current={path.startsWith(s.href) ? 'page' : undefined}>
                  <small>{s.n}</small>
                  <span>{s.label}</span>
                  <i aria-hidden="true">→</i>
                </Link>
              ))}
            </nav>
            <div className="menu-foot">
              {signInRequired && <form action={signOut}><button>Sign out</button></form>}
              <span className="tiny">Greater Boston · Dealroom imports, CSV and the team</span>
            </div>
          </div>
        </>
      )}
    </>
  );
}
