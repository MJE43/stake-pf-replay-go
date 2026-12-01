import { useEffect, useState } from 'react';
import { GetStream, TailRounds } from '@wails/go/livehttp/LiveModule';
import type { livestore } from '@wails/go/models';
import { EventsOn } from '@wails/runtime/runtime';
import { callWithRetry, waitForWailsBinding } from '@/lib/wails';
import type { ObservedRound } from '@/lib/seed-cadence';

const PAGE_SIZE = 5000;
const DISCONNECT_AFTER_MS = 30_000;

interface CadenceStream {
  stream: livestore.LiveStream;
  rounds: ObservedRound[];
  currentNonce: number | null;
  lastRoundAt: number | null;
  lastActivityAt: number | null;
}

function timestamp(value: unknown) {
  const ms = typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isFinite(ms) && ms > 0 ? ms : null;
}

export function useCadenceStream(streamId: string) {
  const [data, setData] = useState<CadenceStream | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [revision, setRevision] = useState(0);
  const [clock, setClock] = useState(Date.now);

  useEffect(() => {
    let stopped = false;
    let loaded = false;
    let subscribed: Array<() => void> = [];
    let pending = new Map<number, ObservedRound>();
    let newestNonce: number | null = null;
    let lastRoundAt: number | null = null;
    let lastActivityAt: number | null = null;

    const observe = (event: { nonce?: number; roundResult?: number }, isRound: boolean) => {
      const { nonce, roundResult } = event;
      if (typeof nonce !== 'number' || !Number.isSafeInteger(nonce) || nonce < 0) return;
      const now = Date.now();
      newestNonce = Math.max(newestNonce ?? nonce, nonce);
      lastActivityAt = now;
      if (!isRound) return;
      lastRoundAt = now;
      if (typeof roundResult === 'number' && Number.isFinite(roundResult)) {
        pending.set(nonce, { nonce, multiplier: roundResult });
      }
    };

    const flush = () => {
      setClock(Date.now());
      if (!loaded) return;
      const events = pending;
      pending = new Map();
      setData((previous) => {
        if (!previous) return previous;
        const currentNonce = newestNonce ?? previous.currentNonce;
        const heartbeat = lastRoundAt ?? previous.lastRoundAt;
        const activity = lastActivityAt ?? previous.lastActivityAt;
        if (!events.size && currentNonce === previous.currentNonce &&
            heartbeat === previous.lastRoundAt && activity === previous.lastActivityAt) return previous;
        let rounds = previous.rounds;
        if (events.size) {
          const first = Math.min(...events.keys());
          const sorted = Array.from(events.values()).sort((a, b) => a.nonce - b.nonce);
          rounds = first > (rounds.at(-1)?.nonce ?? -1)
            ? rounds.concat(sorted)
            : rounds.filter((round) => !events.has(round.nonce)).concat(sorted).sort((a, b) => a.nonce - b.nonce);
        }
        return { ...previous, rounds, currentNonce, lastRoundAt: heartbeat, lastActivityAt: activity };
      });
    };

    setError(null);
    setIsLoadingHistory(true);
    void (async () => {
      try {
        await waitForWailsBinding(['go', 'livehttp', 'LiveModule', 'TailRounds'], { timeoutMs: 10_000 });
        if (stopped) return;
        subscribed.push(EventsOn(`live:tick:${streamId}`, (event) => observe(event, true)));
        subscribed.push(EventsOn(`live:newrows:${streamId}`, (event) => observe(event, Boolean(event.round))));

        const stream = await callWithRetry(() => GetStream(streamId));
        if (stopped) return;
        const currentNonce = timestamp(stream.last_observed_at) !== null || stream.last_observed_nonce > 0
          ? stream.last_observed_nonce
          : null;
        setData(previous => previous ?? {
          stream, rounds: [], currentNonce, lastRoundAt: null,
          lastActivityAt: timestamp(stream.last_observed_at),
        });
        let cursor = -1;
        let savedRoundAt: number | null = null;
        const rounds: ObservedRound[] = [];

        // Read an initial snapshot by nonce while buffering incoming events.
        while (!stopped) {
          const page = await callWithRetry(() => TailRounds(streamId, cursor, PAGE_SIZE));
          if (stopped) return;
          const rows = page.rows ?? [];
          for (const row of rows) {
            if (currentNonce !== null && row.nonce > currentNonce) break;
            if (Number.isFinite(row.round_result)) rounds.push({ nonce: row.nonce, multiplier: row.round_result });
            savedRoundAt = Math.max(savedRoundAt ?? 0, timestamp(row.received_at) ?? 0) || null;
          }
          if (rows.length < PAGE_SIZE || page.lastNonce <= cursor ||
              (currentNonce !== null && page.lastNonce >= currentNonce)) break;
          cursor = page.lastNonce;
        }
        if (stopped) return;
        newestNonce = Math.max(newestNonce ?? -1, currentNonce ?? -1, rounds.at(-1)?.nonce ?? -1);
        if (newestNonce < 0) newestNonce = null;
        lastRoundAt = Math.max(lastRoundAt ?? 0, savedRoundAt ?? 0) || null;
        lastActivityAt = Math.max(lastActivityAt ?? 0, lastRoundAt ?? 0, timestamp(stream.last_observed_at) ?? 0) || null;
        setData({ stream, rounds, currentNonce: newestNonce, lastRoundAt, lastActivityAt });
        setIsLoadingHistory(false);
        loaded = true;
        flush();
      } catch (cause) {
        if (!stopped) setError(cause instanceof Error ? cause : new Error(String(cause)));
      }
    })();

    const interval = window.setInterval(flush, 750);
    return () => {
      stopped = true;
      subscribed.forEach((unsubscribe) => unsubscribe());
      window.clearInterval(interval);
    };
  }, [streamId, revision]);

  return {
    data,
    error,
    isLoadingHistory,
    isConnected: data?.lastActivityAt != null && clock - data.lastActivityAt < DISCONNECT_AFTER_MS,
    refresh: () => setRevision((value) => value + 1),
  };
}
