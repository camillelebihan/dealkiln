import { money } from '@/lib/format';
import { PLACES, type Place } from '@/lib/boston';

export type MapPoint = { place: Place; count: number; funding: number };

const BOUNDS = { minLat: 42.24, maxLat: 42.65, minLon: -71.44, maxLon: -70.99 };
const W = 900;
const KX = Math.cos((42.4 * Math.PI) / 180);
const H = Math.round((W * (BOUNDS.maxLat - BOUNDS.minLat)) / ((BOUNDS.maxLon - BOUNDS.minLon) * KX));

function xy(p: { lat: number; lon: number }) {
  return {
    x: ((p.lon - BOUNDS.minLon) / (BOUNDS.maxLon - BOUNDS.minLon)) * W,
    y: ((BOUNDS.maxLat - p.lat) / (BOUNDS.maxLat - BOUNDS.minLat)) * H,
  };
}

/** Monochrome dot map of Greater Boston. Bubble area follows funding raised; each bubble links to its filtered company list. */
export default function BostonMap({ points, metric = 'funding' }: { points: MapPoint[]; metric?: 'funding' | 'count' }) {
  const max = Math.max(1, ...points.map((p) => (metric === 'funding' ? p.funding : p.count)));
  const sorted = [...points].sort((a, b) => (metric === 'funding' ? b.funding - a.funding : b.count - a.count));
  const label = (p: MapPoint) => (metric === 'funding' ? money(p.funding) : `${p.count}`);

  return (
    <figure className="map">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Map of Greater Boston startup hubs, bubble size by funding raised">
        {Array.from({ length: 9 }, (_, i) => (
          <line key={`v${i}`} x1={(i * W) / 8} y1={0} x2={(i * W) / 8} y2={H} className="grid" />
        ))}
        {Array.from({ length: 9 }, (_, i) => (
          <line key={`h${i}`} x1={0} y1={(i * H) / 8} x2={W} y2={(i * H) / 8} className="grid" />
        ))}
        {PLACES.filter((p) => p.kind === 'city').map((p) => {
          const { x, y } = xy(p);
          return <circle key={p.name} cx={x} cy={y} r={2} className="town" />;
        })}
        {sorted.map((pt) => {
          const { x, y } = xy(pt.place);
          const v = metric === 'funding' ? pt.funding : pt.count;
          const r = Math.max(6, Math.sqrt(v / max) * 70);
          const param = pt.place.kind === 'neighborhood' ? `hood=${encodeURIComponent(pt.place.name)}` : `city=${encodeURIComponent(pt.place.name)}`;
          return (
            <a key={pt.place.name} href={`/companies?${param}`}>
              <circle cx={x} cy={y} r={r} className="bubble" />
              <text x={x + r + 6} y={y - 2} className="place">{pt.place.name}</text>
              <text x={x + r + 6} y={y + 14} className="val">{label(pt)} · {pt.count}</text>
            </a>
          );
        })}
        <text x={W - 16} y={28} textAnchor="end" className="val">N ↑</text>
      </svg>
      <figcaption className="muted">Greater Boston. Bubble size follows {metric === 'funding' ? 'total funding raised' : 'number of companies'}; click a hub to see its companies. Places without coordinates are left off the map.</figcaption>
    </figure>
  );
}
