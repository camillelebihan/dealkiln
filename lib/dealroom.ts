import 'server-only';
import type { CompanyInput } from '@/lib/types';

/**
 * Server-side client for the official Dealroom API (https://developers.dealroom.co).
 * The token never reaches the browser. Field mapping follows the documented
 * company shape: uuid, name, locations[role=hq], taxonomy, funding.total,
 * valuation.value, employees_count, links.website, image.
 */

export class DealroomError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

function config() {
  const token = process.env.DEALROOM_API_TOKEN;
  if (!token) throw new DealroomError('DEALROOM_API_TOKEN is not set on the server.', 500);
  return {
    token,
    base: (process.env.DEALROOM_API_BASE || 'https://api.dealroom.app').replace(/\/$/, ''),
    version: process.env.DEALROOM_API_VERSION || '',
    currency: process.env.DEALROOM_CURRENCY || 'USD',
  };
}

const STATUS_MESSAGES: Record<number, string> = {
  401: 'Dealroom rejected the API token. Check DEALROOM_API_TOKEN.',
  402: 'Your Dealroom API credits are used up for now.',
  403: 'Your Dealroom plan does not include this data.',
  404: 'Dealroom has no record with that id.',
  429: 'Dealroom rate limit hit. Wait a moment and try again.',
};

async function get<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const { token, base, version, currency } = config();
  const url = new URL(base + path);
  for (const [k, v] of Object.entries({ currency, ...params })) {
    if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
  }
  const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Accept: 'application/json' };
  if (version) headers['API-Version'] = version;
  const res = await fetch(url, { headers, cache: 'no-store' });
  if (!res.ok) {
    const retry = res.headers.get('Retry-After');
    const msg = STATUS_MESSAGES[res.status] ?? `Dealroom request failed (${res.status}).`;
    throw new DealroomError(retry ? `${msg} Retry after ${retry}s.` : msg, res.status);
  }
  return res.json() as Promise<T>;
}

// ---------- Search ----------

export type DealroomSearchHit = {
  uuid: string;
  name: string;
  tagline: string | null;
  image: string | null;
  website_domain: string | null;
  hq_city: string | null;
  hq_country: string | null;
  is_unicorn: boolean | null;
};

export async function searchCompanies(q: string, limit = 10): Promise<DealroomSearchHit[]> {
  type Raw = { data?: Record<string, unknown>[] };
  const res = await get<Raw>('/data/search', { q, types: 'company', limit: Math.min(20, limit) });
  return (res.data ?? []).map((d) => ({
    uuid: String(d.uuid),
    name: String(d.name ?? ''),
    tagline: str(d.tagline),
    image: str(d.image),
    website_domain: str(d.website_domain),
    hq_city: str(d.hq_city),
    hq_country: str(d.hq_country),
    is_unicorn: typeof d.is_unicorn === 'boolean' ? d.is_unicorn : null,
  }));
}

// ---------- Companies ----------

export async function getCompany(uuid: string): Promise<CompanyInput> {
  const res = await get<Record<string, unknown>>(`/data/companies/${encodeURIComponent(uuid)}`);
  const body = (res.data && !Array.isArray(res.data) ? res.data : res) as Record<string, unknown>;
  return mapCompany(body);
}

/** List companies with Dealroom's filter DSL, e.g. `and(total_funding[gte]:1000000,classification[in_any]:unicorn)`. */
export async function listCompanies(opts: { filter?: string; sort?: string; limit?: number }) {
  type Raw = { data?: Record<string, unknown>[]; page?: { next_cursor?: string | null } };
  const res = await get<Raw>('/data/companies', {
    filter: opts.filter || undefined,
    sort: opts.sort || undefined,
    limit: Math.max(1, Math.min(500, opts.limit ?? 50)),
    view: 'summary',
  });
  return (res.data ?? []).map(mapCompany);
}

export function mapCompany(c: Record<string, unknown>): CompanyInput {
  const locations = (Array.isArray(c.locations) ? c.locations : []) as Record<string, unknown>[];
  const hq = locations.find((l) => l.role === 'hq') ?? locations[0];
  const taxonomy = (Array.isArray(c.taxonomy) ? c.taxonomy : []) as Record<string, unknown>[];
  const funding = (c.funding ?? {}) as Record<string, unknown>;
  const valuation = (c.valuation ?? {}) as Record<string, unknown>;
  const links = (c.links ?? {}) as Record<string, unknown>;
  return {
    dealroom_uuid: str(c.uuid),
    name: str(c.name) ?? 'Unnamed company',
    tagline: str(c.tagline),
    website: str(links.website) ?? (str(c.website_domain) ? `https://${str(c.website_domain)}` : null),
    logo_url: str(c.image),
    hq_city: str(hq?.city) ?? str(c.hq_city),
    hq_country: str(hq?.country) ?? str(c.hq_country),
    sectors: taxonomy.map((t) => str(t.name)).filter((x): x is string => !!x).slice(0, 8),
    total_funding_usd: num(funding.total),
    valuation_usd: num(valuation.value),
    employees: num(c.employees_count),
    founded_year: num(c.launch_year ?? c.founded_year),
    source: 'dealroom',
    synced_at: new Date().toISOString(),
  };
}

function str(v: unknown): string | null {
  if (v == null) return null;
  if (typeof v === 'string') return v.trim() || null;
  if (typeof v === 'object' && v && 'name' in v) return str((v as { name: unknown }).name);
  return String(v);
}

function num(v: unknown): number | null {
  if (v == null || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}
