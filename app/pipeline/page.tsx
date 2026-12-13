import Link from 'next/link';
import PipelineBoard from '@/components/PipelineBoard';
import { requireMember } from '@/lib/auth';
import type { DealWithCompany } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function PipelinePage() {
  const { supabase } = await requireMember();
  const { data } = await supabase
    .from('deals')
    .select('*, company:companies(id, name, logo_url, website, hq_city, hq_country, sectors), lead:investors(id, name)')
    .order('updated_at', { ascending: false });
  const deals = (data ?? []) as DealWithCompany[];

  return (
    <main className="page">
      <section className="hero tone-evergreen">
        <span className="label">02 — Deal flow</span>
        <h1 className="display">Pipe<em>line</em></h1>
        <p className="lede">Drag a deal to another stage, or use the arrows. Open a card to write the thesis, risks and next step.</p>
      </section>
      <section className="section">
        {deals.length ? (
          <PipelineBoard initial={deals} />
        ) : (
          <p className="lede">No deals yet. Open a <Link href="/companies">company</Link> and choose “Add to pipeline”.</p>
        )}
      </section>
    </main>
  );
}
