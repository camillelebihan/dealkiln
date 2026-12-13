'use client';

import { useState, useTransition } from 'react';
import { dealroomBulk } from '@/app/actions';

const PRESETS = [
  { label: 'Unicorns', filter: 'classification[in_any]:unicorn', sort: '-valuation' },
  { label: 'Raised $10M+', filter: 'total_funding[gte]:10000000', sort: '-total_funding' },
];

export default function DealroomBulk() {
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState('');
  const [limit, setLimit] = useState(50);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        setStatus(null);
        start(async () => {
          const res = await dealroomBulk(filter, sort, limit);
          setStatus(res.ok ? res.message ?? 'Done.' : res.error);
        });
      }}
    >
      <div className="row wrap">
        {PRESETS.map((p) => (
          <button type="button" key={p.label} className="chip" onClick={() => { setFilter(p.filter); setSort(p.sort); }}>
            {p.label}
          </button>
        ))}
      </div>
      <label className="field">
        <span>Filter (Dealroom syntax)</span>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="and(total_funding[gte]:1000000,classification[in_any]:unicorn)" />
      </label>
      <div className="row wrap">
        <label className="field grow">
          <span>Sort</span>
          <input value={sort} onChange={(e) => setSort(e.target.value)} placeholder="-total_funding" />
        </label>
        <label className="field">
          <span>How many (max 500)</span>
          <input type="number" min={1} max={500} value={limit} onChange={(e) => setLimit(Number(e.target.value) || 50)} />
        </label>
      </div>
      <p className="muted">Each pull uses Dealroom API credits. Existing companies are updated, not duplicated.</p>
      <button className="btn" disabled={pending}>{pending ? 'Pulling…' : 'Pull from Dealroom →'}</button>
      {status && <p className="notice">{status}</p>}
    </form>
  );
}
