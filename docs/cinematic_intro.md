# Restored cinematic opening — 29 November 2026

The current opening restores the requested sequence while retaining the original assets:

1. **GTU QOS GAMES PRESENTS**: original logo on black, 2.5-second fade-in/hold/fade-out. The original SVG includes both studio lettering and PRESENTS; its source is unchanged.
2. **Niels Bohr → Richard Feynman → John Bell → Peter Shor**: the original portraits, mathematical overlays, backgrounds and camera/sweep effects; approximately 2.67 seconds per scientist at the original 90 BPM. Cross-fades use the existing panels.
3. **Main menu** opens automatically. Reduced-motion mode retains the studio and the same scientist order, with still panels and shorter scientist durations.

Exactly one persistent progress track stays at the same position throughout. Studio is 0%; scientist scene milestones are 25%, 50%, 75% and 100%. The accessible name is **Intro progress**: this is not a claim that network resources are loaded. Pending resources are separately described as “Preparing the game”; the bounded automatic wait and immediate Skip Intro remain available.

Skip Intro is visible, enabled and keyboard-focused from the first studio frame. Escape and the existing keyboard/tap skip behavior are retained; Tab stays within the controls. Skipping on any scene preserves an existing completion/score record and does not change mission progression. The original soundtrack, synthesis engine and track data are unchanged; audio remains opt-in and continues into the menu through the same AudioContext.

## Verification

- Full frontend suite: **327 passed**, including scene timing/order, one active portrait, matching milestone, same progress DOM element, immediate skip, pending loads, reduced motion, focus and save integrity.
- Full Python suite: **330 passed**, one existing Starlette/httpx deprecation warning.
- Production TypeScript/Vite build and `verify:dist`: passed.
- Chromium 156.0.8078.79: **187 real-browser checks passed** across **1280×720, 360×800, 640×360, 1920×1080, 2560×1440 and 3840×2160**. Studio durations observed were approximately **2.57–2.79 seconds**. Scene order, percentage, fixed track bounding box, visible controls, title/viewport bounds, automatic menu, save-neutral skipping at all five scenes and reduced motion passed.
- Local Pages-like server: **24/24** checks passed.
- Sound lifecycle: **passed** (9 live sources at the first scientist, 18 new voices across the 2.8-second sample, one AudioContext, successful mute/resume and menu handoff); see `results/cinematic/audio.json` and the archived run log. The unchanged first bar is a sustained pad/sub chord, so the audit samples a whole 90-BPM bar rather than requiring a new oscillator in an arbitrary short silent/sustaining slice.
- Original art, music, scientific engine/data, mission mechanics, scoring, saves and workflows were verified unchanged in `results/cinematic/preservation.json`.

Initial audio timing failures are preserved as `audio_initial_timing_failure.json` and `audio_short_window_failure.json`. The old audit measured during the restored studio lead-in; a second 1.5-second window during the first sustained pad bar could contain no newly created voices despite active audio. The revised audit waits for Bohr, requires live sound sources, and requires new voice scheduling across a complete bar. Audio assertions were strengthened around the actual arrangement; the soundtrack was not changed to satisfy a test.

Selected screenshots are in `docs/screenshots/current/intro*.webp`, with updated capture hashes in `manifest.json`. README previews now show the studio and each scientist. Other current showcase screenshots are retained from their documented production capture. The report and presentation were refreshed to avoid describing the previous gallery layout; their science sections and team credits were retained. PDF/HTML companions use the documented generation tools rather than native PowerPoint export.

The new layout was visually inspected at desktop, portrait mobile and 360p landscape. This is browser viewport emulation, not a physical-device test. Firefox/WebKit were not newly run locally; their package installation remains network-blocked. No live update is claimed: no commit, push, PR, branch creation or Git identity change was made.

## Reproduce

```bash
cd /workspace/QTA6
.venv/bin/pytest
cd frontend
npm test
npm run build
npm run verify:dist
npm run preview
# With an installed Playwright browser (from another terminal):
node e2e/opening.cjs http://127.0.0.1:4173/
node e2e/audio.cjs http://127.0.0.1:4173/ ../results/cinematic/audio.json
```

This cloud instance used the existing system-Chromium preload; the application and CI do not depend on that local helper. Generated PNG captures are ignored; selected WebP images and JSON/log evidence are retained for review. Historical validation reports describe their own earlier release rather than this restored intro.
