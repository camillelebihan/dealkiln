/** Small monochrome column chart for yearly figures. */
export default function MiniBars({
  data,
  fmt,
  label,
}: {
  data: { label: string; value: number | null }[];
  fmt: (n: number) => string;
  label: string;
}) {
  const pts = data.filter((d) => d.value != null) as { label: string; value: number }[];
  if (!pts.length) return <p className="muted">No figures yet.</p>;
  const W = 320;
  const H = 140;
  const max = Math.max(...pts.map((p) => p.value), 1);
  const bw = Math.min(40, (W - 10) / pts.length - 8);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {pts.map((p, i) => {
        const h = Math.max(2, (p.value / max) * (H - 44));
        const x = 4 + i * ((W - 8) / pts.length) + ((W - 8) / pts.length - bw) / 2;
        const y = H - 20 - h;
        const showValue = i === 0 || i === pts.length - 1 || p.value === max;
        return (
          <g key={p.label}>
            <rect x={x} y={y} width={bw} height={h} className="bc" />
            {showValue && <text x={x + bw / 2} y={y - 5} textAnchor="middle" className="lbl">{fmt(p.value)}</text>}
            <text x={x + bw / 2} y={H - 5} textAnchor="middle" className="axis">{p.label}</text>
          </g>
        );
      })}
    </svg>
  );
}
