'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { dealroomImport, dealroomSearch } from '@/app/actions';
import type { DealroomSearchHit } from '@/lib/dealroom';

export default function DealroomSearch() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<DealroomSearchHit[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function search(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await dealroomSearch(q);
      if (res.ok) setHits(res.data ?? []);
      else setError(res.error);
    });
  }

  async function add(uuid: string) {
    setBusy(uuid);
    setError(null);
    const res = await dealroomImport(uuid);
    setBusy(null);
    if (res.ok && res.data) router.push(`/companies/${res.data.id}`);
    else if (!res.ok) setError(res.error);
  }

  return (
    <div className="stack">
      <form onSubmit={search} className="row">
        <label className="field grow">
          <span>Search Dealroom</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Company name or website" />
        </label>
        <button className="btn" disabled={pending || !q.trim()}>{pending ? 'Searching…' : 'Search'}</button>
      </form>
      {error && <p className="notice">{error}</p>}
      {hits.length > 0 && (
        <ul className="hits">
          {hits.map((h) => (
            <li key={h.uuid}>
              {h.image ? <img src={h.image} alt="" className="logo" /> : <span className="logo">{h.name.slice(0, 1)}</span>}
              <div className="grow">
                <strong>{h.name}</strong>
                <span className="muted">
                  {[h.tagline, [h.hq_city, h.hq_country].filter(Boolean).join(', ')].filter(Boolean).join(' · ')}
                </span>
              </div>
              <button className="btn ghost" onClick={() => add(h.uuid)} disabled={busy === h.uuid}>
                {busy === h.uuid ? 'Adding…' : 'Add →'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
