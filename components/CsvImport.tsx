'use client';

import Papa from 'papaparse';
import { useState, useTransition } from 'react';
import { importRows } from '@/app/actions';
import { guessMapping, MAPPABLE, toCompanies, type Mapping } from '@/lib/csv';

export default function CsvImport() {
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Mapping>({});
  const [fileName, setFileName] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onFile(file: File) {
    setStatus(null);
    setFileName(file.name);
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        const h = res.meta.fields ?? [];
        setHeaders(h);
        setRows(res.data);
        setMapping(guessMapping(h));
      },
      error: () => setStatus('That file could not be read as CSV.'),
    });
  }

  const companies = rows.length && mapping.name ? toCompanies(rows, mapping) : [];

  return (
    <div className="stack">
      <label className="drop">
        <input type="file" accept=".csv,text/csv" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
        <span className="drop-title">{fileName || 'Choose a CSV file'}</span>
        <span className="muted">A Dealroom export, a CRM export or your own sheet. Columns are matched automatically.</span>
      </label>

      {headers.length > 0 && (
        <>
          <div className="map-grid">
            {MAPPABLE.map((m) => (
              <label key={m.key} className="field">
                <span>{m.label}</span>
                <select
                  value={mapping[m.key] ?? ''}
                  onChange={(e) => setMapping({ ...mapping, [m.key]: e.target.value || undefined })}
                >
                  <option value="">— not imported —</option>
                  {headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>

          <p className="muted">
            {mapping.name
              ? `${companies.length} companies ready. Existing ones are updated, not duplicated.`
              : 'Pick the column that holds the company name.'}
          </p>

          {companies.length > 0 && (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Name</th><th>HQ</th><th>Sectors</th><th className="num">Funding</th></tr>
                </thead>
                <tbody>
                  {companies.slice(0, 5).map((c, i) => (
                    <tr key={i}>
                      <td>{c.name}</td>
                      <td>{[c.hq_city, c.hq_country].filter(Boolean).join(', ') || '—'}</td>
                      <td>{c.sectors?.slice(0, 3).join(', ') || '—'}</td>
                      <td className="num">{c.total_funding_usd ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <button
            className="btn"
            disabled={!companies.length || pending}
            onClick={() =>
              start(async () => {
                const res = await importRows(companies);
                setStatus(res.ok ? res.message ?? 'Imported.' : res.error);
              })
            }
          >
            {pending ? 'Importing…' : `Import ${companies.length} companies →`}
          </button>
        </>
      )}
      {status && <p className="notice">{status}</p>}
    </div>
  );
}
