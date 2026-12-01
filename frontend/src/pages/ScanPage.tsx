import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { bindings } from '@wails/go/models';
import { ScanForm } from '@/components';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export function ScanPage() {
  const [result, setResult] = useState<bindings.ScanResult>();
  const hits = [...(result?.Hits ?? [])].sort((a, b) => a.Nonce - b.Nonce);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="workspace-title">Replay revealed seeds</h1>
        <p className="workspace-description">Recompute Stake Originals outcomes from a revealed server seed, client seed, and nonce.</p>
      </header>
      <div className="workspace-columns">
        <div className="min-w-0 space-y-5">
          <ScanForm onCompleted={setResult} />
          <Link to="/keno-b2b" className="inline-block text-sm text-primary underline underline-offset-4">
            Review Keno back-to-back hits
          </Link>
        </div>
        <section className="workspace-results min-w-0" aria-labelledby="matching-outcomes">
          <h2 id="matching-outcomes" className="font-display text-2xl font-bold">Matching outcomes</h2>
          <p className="workspace-description" role="status">
            {result ? `${hits.length.toLocaleString()} stored ${hits.length === 1 ? 'match' : 'matches'}${result.TimedOut ? ' · Reached the time limit' : ''}` : 'Run a replay to see matching nonces and their results here.'}
          </p>
          {hits.length > 0 && (
            <div className="mt-4 overflow-hidden rounded-md border border-border">
              <Table>
                <TableHeader><TableRow><TableHead scope="col">Nonce</TableHead><TableHead scope="col" className="text-right">Result</TableHead></TableRow></TableHeader>
                <TableBody>
                  {hits.slice(0, 10).map((hit) => (
                    <TableRow key={hit.Nonce}>
                      <TableCell className="font-mono">{hit.Nonce.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-mono">{hit.Metric.toLocaleString(undefined, { maximumFractionDigits: 8 })}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          {result && (
            <Link to={`/runs/${result.RunID}`} className="mt-4 inline-block text-sm font-medium text-primary underline underline-offset-4">
              Open saved run and export
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}
