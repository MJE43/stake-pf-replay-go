# WEN? Distillation Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans for the inline implementation.

**Goal:** Make WEN? a revealed-seed replay and live monitoring desktop app.

**Architecture:** Keep replay and live bindings in the current host. Retain companion source for later extraction and exclude it from WEN?'s runtime.

**Tech Stack:** Go, Wails v2, React, TypeScript, Vite.

**Spec:** docs/wails-companion-design.md. The companion build is deferred per the latest scope.

- [ ] Remove auth and script initialization and binding from main.go. Verify the replay and live modules remain wired.
- [ ] Remove companion routes from App.tsx and distill Layout.tsx to Replay, Saved Runs, and Live Streams. Keep Keno accessible from Replay.
- [ ] Update PRODUCT.md and verify the frontend build and root Go module. Check scan game coverage and preserve live ingest.
- [ ] Generate image concepts for Replay and Live Stream Detail, then use the chosen direction to implement the design system and retained screens.
- [ ] Build and verify the Wails app through real replay and live monitoring workflows.
