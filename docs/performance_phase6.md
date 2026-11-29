# Performance (measured at this commit; Phase VI features not built)

All sizes are of the production build in `frontend/dist` (`npm run build`, then `npm run verify:dist`).

| Asset | Raw | gzip -9 | When it loads |
|---|---|---|---|
| entry JavaScript (`index-*.js`) | 441 kB | 141 kB | at start (grew with the panorama menu, Q-PHONE, profile and Challenge screens, which are not lazy) |
| entry CSS (`index-*.css`) | 40 kB | 10 kB | at start |
| fonts (Inter 400/600, JetBrains Mono) | 69 kB | woff2 (already compressed) | at start; Orbitron/Rajdhani subsets in the CSS |
| `data/campaign.json` (37 missions) | 4.27 MB | **224 kB** (`gzip -9`; the 31-mission file was 3.62 MB / 181 kB measured the same way) | at start, in parallel with the opening; GitHub Pages compresses text responses |
| mission workspace chunk (now includes the circuit-puzzle, alarm-triage and portfolio workspaces) | 105 kB | 31 kB | first mission or when idle |
| KaTeX chunk + CSS + fonts | 259 kB + 26 kB + ~190 kB fonts | 76 kB + 7 kB | when formulas are first shown (the opening uses it) |
| Circuit Lab / Codex / Settings / Credits / Sandbox / histogram | 5–10 kB each | 2–4 kB each | on first use or warmed when idle |

* **No misleading loading indicator.** The opening's percentage is the smaller of the sequence's progress and the share of finished real tasks; if the sequence ends first it says "Preparing the game" and shows the real count (tests in `tests/opening.test.tsx`).
* **A stalled chunk ends in a message with a Reload button** after 12 s instead of an endless "Loading…" (`tests/lazy_slow.test.tsx`).
* **Static hosting:** relative base, hashed asset names (long-lived caching is safe), `404.html`, `.nojekyll`. No service worker (a stale-cache risk judged worse than none; see `deployment.md`).
* **Existing performance audits:** `e2e/perf.cjs` (run with `npm run e2e:perf`) and `docs/phase5_performance.md` for frame timing and interaction latency of the earlier build.
* **Not measured here:** real-network load time from github.io (not reachable from the development environment); low-end mobile hardware; the effect of 60 missions (a second data file would be loaded per district, not at start).

**Not measured, and therefore not claimed:** frame rate of the animated panorama on low-end devices (it is a static SVG with CSS animations that stop under reduced motion), memory use, and interaction cost of a large map. The 60-FPS target of the brief is **unverified**.
