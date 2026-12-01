import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { CADENCE_TIERS, evaluateCadence, summarizeTier } from '@/lib/seed-cadence';
import type { CadenceTier, NonceGap, ObservedRound } from '@/lib/seed-cadence';

const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 });
const score = new Intl.NumberFormat(undefined, { maximumFractionDigits: 4 });
const formatNumber = (value: number | null) => value === null ? '—' : number.format(value);
const formatTier = (tier: CadenceTier) => number.format(tier) + '×+';
const PAGE_SIZE = 8;

export function SeedCadence({ rounds, currentNonce }: {
  rounds: readonly ObservedRound[];
  currentNonce: number | null;
}) {
  const [tier, setTier] = useState<CadenceTier>(1066);
  const [horizon, setHorizon] = useState(500);
  const summaries = useMemo(
    () => CADENCE_TIERS.map((threshold) => summarizeTier(rounds, threshold, currentNonce ?? 0)),
    [rounds, currentNonce],
  );
  const summary = summaries[CADENCE_TIERS.indexOf(tier)];
  const forecast = useMemo(() => evaluateCadence(rounds, tier, horizon, currentNonce ?? 0), [rounds, tier, horizon, currentNonce]);

  return (
    <>
      <section aria-labelledby="multiplier-cadence" className="cadence-section">
        <div className="cadence-section-header">
          <h2 id="multiplier-cadence">Multiplier cadence</h2>
          <p>Current seed · {number.format(rounds.length)} observed rounds</p>
        </div>
        <div className="overflow-x-auto">
          <table className="cadence-table">
            <thead>
              <tr>
                <th scope="col">Tier</th>
                <th scope="col">Last hit nonce</th>
                <th scope="col">Nonces since hit</th>
                <th scope="col">Median gap</th>
                <th scope="col">Complete gaps</th>
              </tr>
            </thead>
            <tbody>
              {summaries.map((row) => (
                <tr key={row.tier} data-selected={row.tier === tier}>
                  <th scope="row">
                    <label>
                      <input type="radio" name="cadence-tier" checked={row.tier === tier} onChange={() => setTier(row.tier)} />
                      {formatTier(row.tier)}
                    </label>
                  </th>
                  <td>{row.lastHit === null ? <span className="cadence-missing">No hit observed</span> : formatNumber(row.lastHit)}</td>
                  <td>{formatNumber(row.currentGap)}</td>
                  <td>{formatNumber(row.median)}</td>
                  <td>{number.format(row.gaps.length)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="gap-history" className="cadence-section">
        <div className="cadence-section-header">
          <h2 id="gap-history">{formatTier(tier)} gap history</h2>
        </div>
        <div className="cadence-history">
          <div className="min-w-0">
            {summary.gaps.length ? (
              <GapHistogram gaps={summary.gaps} currentGap={summary.currentGap} />
            ) : (
              <div className="cadence-empty">
                <p>No completed gaps</p>
                <span>Two hits with every intervening round observed make one complete gap.</span>
                {summary.currentGap !== null && <span>{number.format(summary.currentGap)} nonces since the last observed hit.</span>}
              </div>
            )}
            <p className="cadence-note">Completed gaps use consecutive observed rounds. A missing round breaks the sequence.</p>
            {summary.gaps.length > 0 && <GapRecords key={tier} gaps={summary.gaps} />}
          </div>

          <aside className="cadence-analysis" aria-labelledby="cadence-analysis">
            <h3 id="cadence-analysis">Next hit estimate</h3>
            <label className="cadence-horizon">
              <span>Next</span>
              <select value={horizon} onChange={(event) => setHorizon(Number(event.target.value))}>
                {[100, 500, 1000].map((value) => <option key={value} value={value}>{number.format(value)} nonces</option>)}
              </select>
            </label>
            <dl>
              <div><dt>Hit-rate baseline</dt><dd>{forecast.baseline === null ? '—' : percent.format(forecast.baseline)}</dd></div>
              <div><dt>Cadence estimate</dt><dd>{forecast.cadence === null ? '—' : percent.format(forecast.cadence)}</dd></div>
            </dl>
            <p className="cadence-note">
              {!forecast.hasValidationSample
                ? 'More complete windows are needed to validate a cadence estimate.'
                : forecast.cadence !== null
                  ? 'The cadence model scored better than the baseline in the walk-forward check.'
                  : forecast.improved
                    ? 'The current gap has too little comparable history for an estimate.'
                    : 'The cadence model did not improve on the baseline.'}
            </p>
            <details className="cadence-method">
              <summary>How estimates are checked</summary>
              <p>The baseline uses the seed’s observed hit rate and assumes independent rounds. The cadence model adjusts that baseline using past windows that started with a similar elapsed gap.</p>
              <p>Each prediction is scored on the next complete window using only earlier data. Lower Brier scores indicate better probability estimates.</p>
              <p>{number.format(forecast.scored)} scored windows · {number.format(forecast.positive)} with hits. Validation requires at least 30 scored windows and five of each outcome.</p>
              {forecast.baselineScore !== null && forecast.cadenceScore !== null && (
                <p>Brier score: {score.format(forecast.baselineScore)} baseline · {score.format(forecast.cadenceScore)} cadence.</p>
              )}
            </details>
          </aside>
        </div>
      </section>
    </>
  );
}

function GapHistogram({ gaps, currentGap }: { gaps: readonly NonceGap[]; currentGap: number | null }) {
  const { bins, limit, width } = useMemo(() => {
    const maximum = gaps.reduce((max, gap) => Math.max(max, gap.length), Math.max(1, currentGap ?? 0));
    const magnitude = 10 ** Math.floor(Math.log10(maximum / 10));
    const width = Math.max(1, Math.ceil(maximum / (10 * magnitude)) * magnitude);
    const counts = Array.from({ length: Math.floor(maximum / width) + 1 }, () => 0);
    gaps.forEach(({ length }) => { counts[Math.floor(length / width)] += 1; });
    return {
      width,
      limit: counts.length * width,
      bins: counts.map((count, index) => ({ midpoint: (index + 0.5) * width, count })),
    };
  }, [gaps, currentGap]);

  return (
    <figure aria-label="Distribution of completed nonce gaps">
      <div className="cadence-chart-key">
        <span>Completed gaps</span>
        {currentGap !== null && <span><i aria-hidden="true" /> Current gap · {number.format(currentGap)}</span>}
      </div>
      <div className="h-[184px] min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={bins} margin={{ left: 0, right: 18, top: 10, bottom: 4 }}>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
            <XAxis dataKey="midpoint" type="number" domain={[0, limit]} tickFormatter={number.format} stroke="hsl(var(--muted-foreground))" fontSize={11} />
            <YAxis allowDecimals={false} width={34} tickFormatter={number.format} stroke="hsl(var(--muted-foreground))" fontSize={11} />
            <Tooltip
              labelFormatter={(value) => number.format(Number(value) - width / 2) + '–' + number.format(Number(value) + width / 2 - 1) + ' nonces'}
              contentStyle={{ background: 'hsl(var(--background))', borderColor: 'hsl(var(--border))' }}
              itemStyle={{ color: 'hsl(var(--foreground))' }}
            />
            <Bar dataKey="count" name="Completed gaps" fill="var(--cadence-accent)" isAnimationActive={false} />
            {currentGap !== null && <ReferenceLine x={currentGap} stroke="var(--cadence-marker)" strokeDasharray="4 4" strokeWidth={2} />}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="cadence-axis">Gap length in nonces</figcaption>
    </figure>
  );
}

function GapRecords({ gaps }: { gaps: readonly NonceGap[] }) {
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<NonceGap | null>(null);
  const lastPage = Math.ceil(gaps.length / PAGE_SIZE) - 1;
  const visiblePage = Math.min(page, lastPage);
  const end = gaps.length - visiblePage * PAGE_SIZE;
  const visible = gaps.slice(Math.max(0, end - PAGE_SIZE), end).reverse();

  return (
    <details className="cadence-method">
      <summary>Inspect completed gaps ({number.format(gaps.length)})</summary>
      <div className="flex flex-wrap gap-2 py-2">
        {visible.map((gap) => (
          <Button size="sm" variant="outline" key={gap.to} aria-pressed={selected?.to === gap.to} onClick={() => setSelected(gap)}>
            {number.format(gap.length)} nonces · hit {number.format(gap.to)}
          </Button>
        ))}
      </div>
      {selected && <p role="status">Nonce {number.format(selected.from)} → {number.format(selected.to)} · {number.format(selected.length)} nonces</p>}
      {lastPage > 0 && (
        <div className="mt-2 flex items-center gap-2">
          <Button size="sm" variant="outline" disabled={visiblePage === 0} onClick={() => setPage(visiblePage - 1)}>Newer gaps</Button>
          <Button size="sm" variant="outline" disabled={visiblePage === lastPage} onClick={() => setPage(visiblePage + 1)}>Older gaps</Button>
        </div>
      )}
    </details>
  );
}
