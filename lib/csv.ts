import { parseAmount, splitList } from '@/lib/format';
import type { CompanyInput } from '@/lib/types';

/** Column names we recognise, lower-cased. Covers Dealroom exports and most CRM exports. */
const ALIASES: Record<keyof CompanyInput & string, string[]> = {
  name: ['name', 'company', 'company name', 'organization', 'organisation'],
  dealroom_uuid: ['dealroom uuid', 'uuid', 'dealroom id', 'id'],
  tagline: ['tagline', 'description', 'short description'],
  website: ['website', 'url', 'homepage', 'website url'],
  logo_url: ['logo', 'logo url', 'image'],
  hq_city: ['hq city', 'city', 'headquarters city', 'hq location'],
  hq_country: ['hq country', 'country', 'headquarters country'],
  sectors: ['industries', 'industry', 'sectors', 'sector', 'sub industries', 'technologies'],
  tags: ['tags', 'labels'],
  total_funding_usd: ['total funding (usd m)', 'total funding (usd)', 'total funding', 'total funding (eur m)', 'funding'],
  valuation_usd: ['valuation (usd)', 'valuation', 'last valuation', 'latest valuation'],
  employees: ['employees', 'employee count', 'number of employees', 'team size'],
  founded_year: ['launch date', 'founded', 'founded year', 'year founded', 'launch year'],
  last_round: ['last round', 'last funding round', 'latest round', 'last funding type'],
  summary: ['notes', 'summary', 'comment'],
  neighborhood: ['neighborhood', 'neighbourhood', 'district', 'area'],
  universities: ['universities', 'university', 'spinout of', 'alma mater', 'spin-out'],
  is_unicorn: ['unicorn', 'is unicorn'],
  description: ['long description', 'about'],
  revenue_usd: ['revenue', 'revenue (usd)'],
  watchlist: [],
  source: [],
  synced_at: [],
};

export type Mapping = Partial<Record<keyof CompanyInput, string>>;

export function guessMapping(headers: string[]): Mapping {
  const lower = headers.map((h) => h.trim().toLowerCase());
  const mapping: Mapping = {};
  for (const [field, names] of Object.entries(ALIASES)) {
    const idx = names.map((n) => lower.indexOf(n)).find((i) => i >= 0);
    if (idx !== undefined) mapping[field as keyof CompanyInput] = headers[idx];
  }
  return mapping;
}

export function toCompanies(rows: Record<string, string>[], mapping: Mapping): CompanyInput[] {
  const pick = (r: Record<string, string>, f: keyof CompanyInput) => {
    const col = mapping[f];
    return col ? r[col] : undefined;
  };
  const millions = (col: string | undefined) => !!col && /\(\s*(usd|eur)\s*m\s*\)/i.test(col);

  return rows
    .map((r) => {
      const fundingRaw = parseAmount(pick(r, 'total_funding_usd'));
      const founded = String(pick(r, 'founded_year') ?? '').match(/\d{4}/);
      const employees = String(pick(r, 'employees') ?? '').match(/\d[\d,]*/);
      return {
        name: String(pick(r, 'name') ?? '').trim(),
        dealroom_uuid: String(pick(r, 'dealroom_uuid') ?? '').trim() || null,
        tagline: String(pick(r, 'tagline') ?? '').trim() || null,
        website: String(pick(r, 'website') ?? '').trim() || null,
        logo_url: String(pick(r, 'logo_url') ?? '').trim() || null,
        hq_city: String(pick(r, 'hq_city') ?? '').trim() || null,
        hq_country: String(pick(r, 'hq_country') ?? '').trim() || null,
        sectors: splitList(pick(r, 'sectors')),
        tags: splitList(pick(r, 'tags')),
        total_funding_usd: fundingRaw != null && millions(mapping.total_funding_usd) ? fundingRaw * 1e6 : fundingRaw,
        valuation_usd: parseAmount(pick(r, 'valuation_usd')),
        employees: employees ? parseInt(employees[0].replace(/,/g, ''), 10) : null,
        founded_year: founded ? parseInt(founded[0], 10) : null,
        last_round: String(pick(r, 'last_round') ?? '').trim() || null,
        summary: String(pick(r, 'summary') ?? '').trim() || null,
        neighborhood: String(pick(r, 'neighborhood') ?? '').trim() || null,
        universities: splitList(pick(r, 'universities')),
        is_unicorn: mapping.is_unicorn ? /^(yes|true|1|unicorn)$/i.test(String(pick(r, 'is_unicorn') ?? '').trim()) : undefined,
        description: String(pick(r, 'description') ?? '').trim() || null,
        revenue_usd: parseAmount(pick(r, 'revenue_usd')),
      } satisfies CompanyInput;
    })
    .filter((c) => c.name);
}

export const MAPPABLE: { key: keyof CompanyInput; label: string }[] = [
  { key: 'name', label: 'Name' },
  { key: 'dealroom_uuid', label: 'Dealroom id' },
  { key: 'tagline', label: 'Tagline' },
  { key: 'website', label: 'Website' },
  { key: 'hq_city', label: 'HQ city' },
  { key: 'hq_country', label: 'HQ country' },
  { key: 'sectors', label: 'Sectors' },
  { key: 'tags', label: 'Tags' },
  { key: 'total_funding_usd', label: 'Total funding' },
  { key: 'valuation_usd', label: 'Valuation' },
  { key: 'employees', label: 'Employees' },
  { key: 'founded_year', label: 'Founded' },
  { key: 'last_round', label: 'Last round' },
  { key: 'neighborhood', label: 'Neighbourhood' },
  { key: 'universities', label: 'Universities' },
  { key: 'is_unicorn', label: 'Unicorn (yes/no)' },
  { key: 'revenue_usd', label: 'Revenue' },
];
