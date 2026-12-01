/**
 * Sends one observation per Pump Expert round to WEN?.
 * Qualifying bet records include the round observation.
 */
game = "pump";
difficulty = "expert";
betSize = 0; // Observation-only by default.
rounds = 1;

const API_URL = "http://127.0.0.1:17888/live/ingest";
const BET_THRESHOLD = 34;
const LAST_BET_PAUSE_THRESHOLD = 48000; // Set to 0 to disable.
const HIGH_MULTI_THRESHOLD = 1000;
const HIGH_MULTI_TRIGGER_COUNT = 3;
const WINDOW_SIZE = 1000;

const requestHeaders = { "Content-Type": "application/json" };
const highMultipliers = new Uint8Array(WINDOW_SIZE);
let windowIndex = 0;
let windowLength = 0;
let highMultiplierCount = 0;

function sendToAPI(payload) {
  return fetch(API_URL, {
    method: "POST",
    headers: requestHeaders,
    body: JSON.stringify(payload),
    keepalive: true,
  });
}

function betTimestamp(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function pauseWithMessage(message) {
  notification(message, "warning");
  engine.pause();
}

engine.onBetPlaced(function (lastBet) {
  const state = lastBet.state;
  const result = Number(state?.roundResultMultiplier) || 1;
  const round = {
    nonce: Number(lastBet.nonce),
    roundResult: result,
    clientSeed: lastBet.clientSeed,
    serverSeedHashed: lastBet.serverSeedHashed,
  };

  if (result >= BET_THRESHOLD) {
    sendToAPI({
      type: "bet",
      ...round,
      id: String(lastBet.id),
      dateTime: betTimestamp(lastBet.dateTime),
      amount: Number(lastBet.amount),
      payout: Number(lastBet.payout),
      difficulty: state?.difficulty || difficulty,
      roundTarget: state?.roundTargetMultiplier || null,
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(response.status + " " + response.statusText);
        }
        log("Bet ingested: " + result.toFixed(2) + "x @ nonce " + lastBet.nonce);
      })
      .catch((error) => log("Bet ingest failed: " + error));
  } else {
    sendToAPI({ type: "round", ...round }).catch(() => {});
  }

  // Replace the oldest flag and update the count without rescanning the window.
  const isHigh = Number(result >= HIGH_MULTI_THRESHOLD);
  highMultiplierCount += isHigh - highMultipliers[windowIndex];
  highMultipliers[windowIndex] = isHigh;
  windowIndex = (windowIndex + 1) % WINDOW_SIZE;
  windowLength = Math.min(windowLength + 1, WINDOW_SIZE);

  if (highMultiplierCount >= HIGH_MULTI_TRIGGER_COUNT) {
    pauseWithMessage(
      "Paused: multiplier >= " + HIGH_MULTI_THRESHOLD + " occurred " +
        highMultiplierCount + "x in last " + windowLength + " rounds."
    );
    return;
  }

  if (LAST_BET_PAUSE_THRESHOLD && result >= LAST_BET_PAUSE_THRESHOLD) {
    pauseWithMessage(
      "Paused: multiplier " + result.toFixed(2) + "x meets threshold " +
        LAST_BET_PAUSE_THRESHOLD + "."
    );
  }
});

engine.onBettingStopped(function (isManualStop, lastError) {
  playHitSound();
  if (lastError) {
    log("Betting stopped with error: " + lastError);
  } else {
    log("Betting stopped" + (isManualStop ? " (manual)" : ""));
  }
});
