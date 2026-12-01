export const CADENCE_TIERS = [164, 400, 1066, 3200, 11200, 48000] as const;
export type CadenceTier = (typeof CADENCE_TIERS)[number];

export interface ObservedRound {
  nonce: number;
  multiplier: number;
}

export interface NonceGap {
  from: number;
  to: number;
  length: number;
}

export function summarizeTier(rounds: readonly ObservedRound[], tier: CadenceTier, currentNonce: number) {
  let lastHit: number | null = null;
  let previousNonce: number | undefined;
  let segmentHit: number | null = null;
  const gaps: NonceGap[] = [];

  for (const { nonce, multiplier } of rounds) {
    if (nonce !== (previousNonce ?? nonce - 1) + 1) segmentHit = null;
    if (multiplier >= tier) {
      if (segmentHit !== null) gaps.push({ from: segmentHit, to: nonce, length: nonce - segmentHit });
      lastHit = segmentHit = nonce;
    }
    previousNonce = nonce;
  }

  const lengths = gaps.map(({ length }) => length).sort((a, b) => a - b);
  const middle = Math.floor(lengths.length / 2);
  const median = lengths.length === 0 ? null : (lengths[middle] + lengths[Math.floor((lengths.length - 1) / 2)]) / 2;
  return { tier, lastHit, currentGap: lastHit === null ? null : currentNonce - lastHit, median, gaps };
}

const ageBand = (age: number, horizon: number) => age < horizon ? 0 : age < 3 * horizon ? 1 : 2;
const baselineProbability = (hits: number, observed: number, horizon: number) =>
  -Math.expm1(horizon * Math.log1p(-(hits + 0.5) / (observed + 1)));

export function evaluateCadence(rounds: readonly ObservedRound[], tier: CadenceTier, horizon: number, currentNonce: number) {
  const bands = Array.from({ length: 3 }, () => ({ trials: 0, hits: 0 }));
  let observed = 0;
  let hits = 0;
  let scored = 0;
  let positive = 0;
  let baselineLoss = 0;
  let cadenceLoss = 0;
  let lastHit: number | null = null;
  let block: { remaining: number; hit: boolean; band: number; baseline: number; cadence: number | null } | null = null;

  const estimate = (band: number, baseline: number) => {
    const sample = bands[band];
    return sample.trials < 12 ? null : (sample.hits + 8 * baseline) / (sample.trials + 8);
  };

  for (let i = 0; i < rounds.length; i += 1) {
    const round = rounds[i];
    if (i > 0 && round.nonce !== rounds[i - 1].nonce + 1) {
      block = null;
      lastHit = null;
    }
    const hit = round.multiplier >= tier;
    observed += 1;
    if (hit) {
      hits += 1;
      lastHit = round.nonce;
    }

    // Finish scoring the previous prediction before learning its outcome.
    if (block) {
      block.hit ||= hit;
      block.remaining -= 1;
      if (block.remaining > 0) continue;
      const outcome = Number(block.hit);
      if (block.cadence !== null) {
        scored += 1;
        positive += outcome;
        baselineLoss += (block.baseline - outcome) ** 2;
        cadenceLoss += (block.cadence - outcome) ** 2;
      }
      bands[block.band].trials += 1;
      bands[block.band].hits += outcome;
      block = null;
    }

    if (lastHit !== null && observed >= horizon) {
      const band = ageBand(round.nonce - lastHit, horizon);
      const baseline = baselineProbability(hits, observed, horizon);
      block = { remaining: horizon, hit: false, band, baseline, cadence: estimate(band, baseline) };
    }
  }

  const baseline = hits > 0 && observed >= horizon ? baselineProbability(hits, observed, horizon) : null;
  const hasValidationSample = scored >= 30 && positive >= 5 && scored - positive >= 5;
  const improved = hasValidationSample && cadenceLoss < baselineLoss;
  const hasCurrentAge = lastHit !== null && rounds.at(-1)?.nonce === currentNonce;
  const cadence = improved && baseline !== null && hasCurrentAge && lastHit !== null
    ? estimate(ageBand(currentNonce - lastHit, horizon), baseline)
    : null;

  return {
    baseline, cadence, scored, positive, hasValidationSample, improved,
    baselineScore: scored ? baselineLoss / scored : null,
    cadenceScore: scored ? cadenceLoss / scored : null,
  };
}
