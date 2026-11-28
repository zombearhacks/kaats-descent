# ADR 0001: Vite + TypeScript, Canvas 2D, no game framework

- Status: accepted
- Date: 2026-10-09

## Context

The predecessor (Nerissa's Reef) is a single 1,300-line HTML file. This game has roughly three times the content (10 weapons with evolutions, 4 bosses, status combos, meta-progression) and is expected to keep growing.

## Decision

- **Vite + TypeScript** with ES modules, built to a static `dist/` (relative base, so it runs from any host or subpath).
- **Canvas 2D** with a hand-written loop, spatial grid and renderer. No Phaser or other engine.
- **Procedural art and synthesized audio**: zero binary assets.
- **localStorage** for saves, with JSON export/import as the backup path. No backend.

## Why

- Typed content tables (`data.ts`) catch balance-data mistakes at compile time and make new weapons a data change plus one behaviour function.
- A static bundle deploys anywhere for free and has no server to secure.
- No engine keeps the bundle tiny and the fundamentals visible; nothing here needs physics or scene graphs.
- No assets means no licensing questions and nothing blocking on art.

## Consequences

- A build step now exists (the predecessor had none).
- Canvas 2D caps on-screen enemies at a few hundred; the director is tuned to 420. Going well past that would mean WebGL.
- Saves are per-browser. Cross-device sync or leaderboards would need a backend and a new ADR.
- Swapping in sprite art later touches `sprites.ts` and `render.ts` only.

## Alternatives considered

- **Single HTML file**: simplest to share, but unmaintainable at this size.
- **Phaser 3**: faster for some features, heavier bundle, and framework knowledge instead of transferable fundamentals.
