'use client';

import { useState, useTransition } from 'react';
import { dealroomSync } from '@/app/actions';

export default function SyncButton({ id }: { id: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="row wrap" style={{ alignItems: 'center' }}>
      <button
        className="btn ghost"
        disabled={pending}
        onClick={() => start(async () => {
          const r = await dealroomSync(id);
          setMsg(r.ok ? r.message ?? 'Synced.' : r.error);
        })}
      >
        {pending ? 'Syncing…' : '↻ Sync from Dealroom'}
      </button>
      {msg && <span className="muted">{msg}</span>}
    </div>
  );
}
