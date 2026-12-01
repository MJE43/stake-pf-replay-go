# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

The interface runs in a Wails desktop shell on Windows, macOS, and Linux. The full replay workflow uses the desktop Go bindings.

## Users

WEN? primarily serves Stake Originals players reviewing outcomes after a server seed has been revealed. They want to reconstruct a particular outcome or find which nonces in a range match a condition they choose.

## Product Purpose

Replay Stake Originals outcomes from known inputs. The primary workflow is to enter the revealed server seed and client seed, choose a game and nonce range, set a match condition, then inspect or export the results. A successful review lets the player tie each hit back to its nonce and reproduce the result from the same inputs.

## Positioning

WEN? reconstructs historical outcomes using the game rules and seed inputs. A scan answers a question about a specific seed and nonce range. It does not predict outcomes for an unrevealed seed.

## Operating Context

- Desktop scan results include a run summary and matching nonces. Saved runs let the player return to earlier results.
- Scan inputs include game-specific settings. Keno back-to-back scanning has a dedicated workflow.
- Live stream monitoring remains available alongside replay and saved runs.

## Capabilities and Constraints

- Deterministic replay uses the revealed server seed, client seed, nonce, and applicable game parameters. The same inputs should reproduce the same outcome.
- The server seed hash is a commitment that the player can compare with the hash of a revealed seed. Replay requires the revealed seed itself.
- Desktop scan processing and run history use local Go code and SQLite.
- Live ingest accepts incoming bet data. Account management, scripting, and API betting are planned for a separate desktop companion.

## Brand Commitments

The desktop product name is WEN?. The repository includes the WEN logo at `frontend/src/assets/images/WEN-LOGO.webp`.

## Evidence on Hand

- `docs/PRD.md` describes the original replay and verification jobs.
- `backend/internal/engine/` contains deterministic RNG tests and golden vectors.
- `frontend/src/App.tsx` defines the current desktop routes.

## Product Principles

1. Make the path from seed inputs to reviewable results easy to follow.
2. Keep inputs, match criteria, and nonce-level results traceable.
3. Keep saved and exported results useful for later review.
4. Describe outcomes in terms of the supplied seeds, game settings, and nonce range.
