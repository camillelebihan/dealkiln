export function money(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return '—';
  const abs = Math.abs(n);
  if (abs >= 1e12) return '$' + trim(n / 1e12) + 'T';
  if (abs >= 1e9) return '$' + trim(n / 1e9) + 'B';
  if (abs >= 1e6) return '$' + trim(n / 1e6) + 'M';
  if (abs >= 1e3) return '$' + trim(n / 1e3) + 'K';
  return '$' + Math.round(n);
}

function trim(x: number) {
  return x >= 100 ? Math.round(x).toString() : x.toFixed(1).replace(/\.0$/, '');
}

export function int(n: number | null | undefined): string {
  return n == null ? '—' : Math.round(n).toLocaleString('en-US');
}

export function place(city: string | null, country: string | null): string {
  return [city, country].filter(Boolean).join(', ') || '—';
}

export function date(s: string | null | undefined): string {
  if (!s) return '—';
  return new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Parse "$1.2M", "€300k", "1,500,000", "2B" into a number. */
export function parseAmount(v: unknown): number | null {
  if (v == null) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v).trim().replace(/[$€£,\s]/g, '').toUpperCase();
  if (!s) return null;
  const m = s.match(/^(-?\d+(?:\.\d+)?)([KMBT])?$/);
  if (!m) return null;
  const mult = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 }[m[2] as 'K' | 'M' | 'B' | 'T'] ?? 1;
  return parseFloat(m[1]) * mult;
}

export function splitList(v: unknown): string[] {
  if (v == null) return [];
  if (Array.isArray(v)) return v.map(String).map((x) => x.trim()).filter(Boolean);
  return String(v).split(/[;,|]/).map((x) => x.trim()).filter(Boolean);
}
