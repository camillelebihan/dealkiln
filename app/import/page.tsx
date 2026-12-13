import CsvImport from '@/components/CsvImport';
import DealroomBulk from '@/components/DealroomBulk';
import DealroomSearch from '@/components/DealroomSearch';
import { requireMember } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function ImportPage() {
  await requireMember();
  const hasKey = !!process.env.DEALROOM_API_TOKEN;

  return (
    <main className="page">
      <section className="hero tone-orchid">
        <span className="label">04 — Data in</span>
        <h1 className="display">Im<em>port</em></h1>
        <p className="lede">Bring companies in from the Dealroom API or from a CSV export. Re-importing updates existing profiles and keeps the team&apos;s notes and tags.</p>
      </section>

      {!hasKey && (
        <section className="section">
          <p className="notice">The Dealroom API is not connected yet. Add DEALROOM_API_TOKEN to the server environment to turn on search and bulk pulls. CSV import works without it.</p>
        </section>
      )}

      <section className="section split">
        <div className="stack">
          <span className="label">01</span>
          <h2 className="h2">One company</h2>
          <DealroomSearch />
        </div>
        <div className="stack">
          <span className="label">02</span>
          <h2 className="h2">A list</h2>
          <DealroomBulk />
        </div>
      </section>

      <section className="section">
        <span className="label">03</span>
        <h2 className="h2">CSV file</h2>
        <CsvImport />
      </section>
    </main>
  );
}
