export const STAGES = ['sourcing', 'screening', 'analysis', 'ic', 'closed', 'passed'] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_LABEL: Record<Stage, string> = {
  sourcing: 'Sourcing',
  screening: 'Screening',
  analysis: 'Analysis',
  ic: 'Committee',
  closed: 'Closed',
  passed: 'Passed',
};

export type Company = {
  id: string;
  dealroom_uuid: string | null;
  name: string;
  tagline: string | null;
  website: string | null;
  logo_url: string | null;
  hq_city: string | null;
  hq_country: string | null;
  sectors: string[];
  tags: string[];
  total_funding_usd: number | null;
  valuation_usd: number | null;
  employees: number | null;
  founded_year: number | null;
  last_round: string | null;
  watchlist: boolean;
  summary: string | null;
  source: 'manual' | 'csv' | 'dealroom';
  synced_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type CompanyInput = Partial<Omit<Company, 'id' | 'created_at' | 'updated_at' | 'created_by'>> & { name: string };

export type Deal = {
  id: string;
  company_id: string;
  stage: Stage;
  round_type: string | null;
  ask_usd: number | null;
  pre_money_usd: number | null;
  thesis: string | null;
  risks: string | null;
  owner: string | null;
  next_step: string | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
};

export type DealWithCompany = Deal & {
  company: Pick<Company, 'id' | 'name' | 'logo_url' | 'hq_city' | 'hq_country' | 'sectors'> | null;
};

export type Note = {
  id: string;
  company_id: string;
  author: string;
  body: string;
  created_at: string;
};
