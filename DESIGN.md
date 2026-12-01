# WEN? design system

## Direction

A desktop workspace for examining seed inputs and outcomes. The default theme uses a warm paper background, dark ink, and deep green for selection and primary actions. The alternate dark theme uses charcoal surfaces and muted green. Use borders to define structure and reserve color for interactive states and meaning.

## Shared tokens

The source of truth is frontend/src/styles/globals.css. Use its semantic surface, content, border, focus, and action tokens so components adapt to either theme. Georgia and Cambria provide the serif hierarchy. Fira Sans handles controls and body text. Fira Code is reserved for seeds, nonces, metrics, and identifiers.

## Screen patterns

- Use the horizontal WEN? navigation for Replay, Saved Runs, and Live Streams. Use the workspace width and title styles across those routes and their detail views.
- Keep Replay inputs next to matching outcomes at desktop widths. Stack the form and results when the window narrows. Keep the latest replay in view and link to its saved run for full results or export.
- Use aligned table headers and tabular numbers for comparing outcomes. Keep seed identifiers copyable where the workflow supplies them.
- Start live monitoring with connection status and latest bets. Keep Pump cadence analysis in its own tab and keep import, filters, and export behavior on the existing data paths.
- Use visible focus, semantic labels, and text alongside status colors. Use the enabled, disabled, loading, error, and empty states from the shared controls.
