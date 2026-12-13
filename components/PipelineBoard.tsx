'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { moveDeal } from '@/app/actions';
import Logo from '@/components/Logo';
import { money } from '@/lib/format';
import { STAGES, STAGE_LABEL, type DealWithCompany, type Stage } from '@/lib/types';

export default function PipelineBoard({ initial }: { initial: DealWithCompany[] }) {
  const [deals, setDeals] = useState(initial);
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<Stage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  function drop(stage: Stage) {
    const id = dragId;
    setOver(null);
    setDragId(null);
    if (!id) return;
    const before = deals;
    const deal = deals.find((d) => d.id === id);
    if (!deal || deal.stage === stage) return;
    setDeals(deals.map((d) => (d.id === id ? { ...d, stage } : d)));
    start(async () => {
      const r = await moveDeal(id, stage);
      if (!r.ok) { setDeals(before); setError(r.error); }
    });
  }

  /** Keyboard / touch alternative to dragging. */
  function step(id: string, dir: 1 | -1) {
    const deal = deals.find((d) => d.id === id);
    if (!deal) return;
    const next = STAGES[STAGES.indexOf(deal.stage) + dir];
    if (!next) return;
    const before = deals;
    setDeals(deals.map((d) => (d.id === id ? { ...d, stage: next } : d)));
    start(async () => {
      const r = await moveDeal(id, next);
      if (!r.ok) { setDeals(before); setError(r.error); }
    });
  }

  return (
    <>
      {error && <p className="notice">{error}</p>}
      <div className="board">
        {STAGES.map((stage, i) => {
          const col = deals.filter((d) => d.stage === stage);
          const total = col.reduce((s, d) => s + (d.ask_usd ?? 0), 0);
          return (
            <div
              key={stage}
              className={`col ${over === stage ? 'over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setOver(stage); }}
              onDragLeave={() => setOver((o) => (o === stage ? null : o))}
              onDrop={(e) => { e.preventDefault(); drop(stage); }}
            >
              <div className="col-head">
                <small>{String(i + 1).padStart(2, '0')}</small>
                <span>{STAGE_LABEL[stage]}</span>
                <em>{col.length} · {money(total)} asked</em>
              </div>
              {col.map((d) => (
                <div
                  key={d.id}
                  className={`card ${dragId === d.id ? 'dragging' : ''}`}
                  draggable
                  onDragStart={(e) => { setDragId(d.id); e.dataTransfer.effectAllowed = 'move'; }}
                  onDragEnd={() => { setDragId(null); setOver(null); }}
                >
                  <Link href={`/pipeline/${d.id}`} className="co" style={{ textDecoration: 'none' }}>
                    {d.company && <Logo name={d.company.name} logoUrl={d.company.logo_url} website={d.company.website} />}
                    <strong>{d.company?.name ?? 'Unknown company'}</strong>
                  </Link>
                  <span className="muted">{[d.round_type, d.company?.hq_city].filter(Boolean).join(' · ') || '—'}</span>
                  <span className="meta"><span>{money(d.ask_usd)}</span><span>{d.owner?.split('@')[0]}</span></span>
                  {d.lead && <span className="muted">Lead: {d.lead.name}</span>}
                  {d.next_step && <span className="muted">→ {d.next_step}</span>}
                  <span className="row" style={{ gap: 6 }}>
                    <button className="chip" aria-label={`Move ${d.company?.name} back`} disabled={i === 0} onClick={() => step(d.id, -1)}>←</button>
                    <button className="chip" aria-label={`Move ${d.company?.name} forward`} disabled={i === STAGES.length - 1} onClick={() => step(d.id, 1)}>→</button>
                  </span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </>
  );
}
