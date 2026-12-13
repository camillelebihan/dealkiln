'use client';

import { useOptimistic, useTransition } from 'react';
import { toggleWatch } from '@/app/actions';

export default function WatchStar({ id, on, name }: { id: string; on: boolean; name: string }) {
  const [value, setValue] = useOptimistic(on);
  const [, start] = useTransition();
  return (
    <button
      className="star"
      aria-pressed={value}
      aria-label={value ? `Remove ${name} from watchlist` : `Add ${name} to watchlist`}
      onClick={() => start(async () => { setValue(!value); await toggleWatch(id, !value); })}
    >
      {value ? '★' : '☆'}
    </button>
  );
}
