# WEN? Replay and desktop companion

## Product boundary

WEN? serves Stake Originals players reviewing revealed seeds. Its home screen is Replay, followed by Saved Runs and Live Streams. A player chooses a supported game, enters a revealed seed pair, and reviews a single nonce or scans a range. Game-specific inputs and the existing Keno back-to-back scan remain available from Replay. Saved Runs keeps summaries, hits, replay inputs where available, and existing exports accessible.

Live Streams keeps its list and detail views, incoming updates, filters, and CSV export. Preserve the loopback ingest endpoint, environment settings, event names, and existing database behavior so current senders keep working.

The desktop companion owns account management, script editing and execution, simulated mode, authenticated API betting, logs, and script session history.

## Packaging and data

Keep both apps in this repository initially so the split can land atomically. Give the companion its own Wails entry point, frontend build, product identity, and single-instance ID. Reuse the existing scripting and auth implementations. The replay app should bind only replay and live modules. The companion should bind auth and scripting and run without starting a live-ingest listener.

For the first release, let the companion open the existing account and script-session stores in place and retain the existing keyring service and account IDs. The replay app will stop opening those stores. Preserve the current replay and live SQLite paths. The split requires no credential export, database move, or data deletion. Close the pre-split desktop version before testing the split with existing data.

## Delivery sequence

1. Add the companion build and move the existing account and scripting frontend entry points to it. Verify startup, account metadata, local simulation, and session history with disposable data. Test the authenticated path through mocks or existing tests.
2. Remove account and scripting routes, navigation, and Go bindings from WEN?. Retain scan, Keno, saved runs, and live ingest behavior. Update the product context to reflect both apps' boundaries.
3. Verify both builds and exercise a representative revealed-seed replay, a saved run and export, and live ingest into a disposable data directory. Compare supported game coverage with the backend registry and identify gaps before the redesign.
4. Use Impeccable to develop image concepts for Replay and Live Stream Detail. Select a direction, then define shared design tokens, navigation, forms, tables, and interaction states. Apply the system to Replay, Saved Runs and Run Detail, and Live Streams List and Detail. Include Keno's controls and results in the review.
5. Verify the rebuilt workflows in Wails, including keyboard navigation, smaller supported window sizes, loading and error states, empty results, CSV export, and live updates.

## Acceptance

- Both Wails apps can build and launch independently.
- WEN? exposes Replay, Saved Runs, and Live Streams. Replay can reach every game supported by the engine.
- Existing runs and live data are readable after the split, and the existing live sender contract still works.
- The companion can read existing account and script-session data and can run a simulated session without relying on WEN?.
- The redesign covers all retained workflows and has a documented design system used by the implemented screens.
