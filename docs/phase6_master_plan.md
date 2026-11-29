# Phase VI — "Complete Game Reinvention": audit, plan and honest status

The Phase VI brief asks for a 60-mission Quantum City 2046 (six renamed districts, an isometric interactive map, six named characters, Q-PHONE, six mini-games, a living restoration system, a research centre, a cinematic N1, per-region audio, a scientific regression suite and 14 documents). That is many weeks of work, of which **most requires new scientific data produced and validated by the Python engines**. This document records what was audited, what was built in the session that wrote it, what was not, and the order in which the rest should be done. **Nothing below the "Built" column is claimed as delivered.**

Priority order from the brief, kept as the rule for every decision: scientific accuracy > keep the working game > gameplay quality > city and story > new missions > visuals > cosmetics.

## 1. Audit of the game as it is (at the commit that carries this file)

| Area | State | Evidence |
|---|---|---|
| Missions | 29 (A1–A4, D1–D6, M1–M6, C1–C8, O1–O4, N1), six districts, a prerequisite tree, 3 difficulty levels | `docs/mission_catalog.md`; `frontend/public/data/campaign.json` |
| Scientific content | executed by the Python engines, exported with provenance, replayed in the browser; exact checks in the browser for decoding, diagnosis and the Circuit Lab (state vector) | `docs/scientific_engine.md`, `docs/scientific_validation.md` |
| Scientific protection | golden digests of every mission's scientific fields, credit prices, test vectors, state machine; Python-to-TypeScript conformance vectors | `frontend/tests/scientific_regression.test.ts`, `tests/engine.test.ts` |
| Gameplay layer | story per mission, live histogram / Bloch sphere / intervals, processor strip, three stars, Quantum XP, 9 levels, 14 badges, optional timed challenge, Circuit Lab, sentinel drag-and-drop, Advanced Scientific Details | `docs/game_design.md`, `docs/quantum_crisis_missions.md` |
| Look and opening | Vice City Classic palette, GTU QOS GAMES studio logo, four-physicist opening with a loading bar never ahead of the real loading | `docs/art_direction.md` |
| Map | a stylised 2D district map with progress dots (not isometric, no zoom/pan, no markers beyond the dots) | `frontend/src/screens/MapScreen.tsx` |
| Characters | six original contacts (Valcourt, Vale, Castellanos, Ndiaye, Brandt, Tessaly), local pre-written text | `frontend/src/content/narrative.ts` |
| Saves | `qta6.save/2` with validated migration from `/1`; Quick Demo has its own key; save file export/import | `frontend/src/engine.ts`, `src/saveFile.ts` |
| Tests | 309 unit tests, 290 Python tests; 12 browser audit suites in Chromium, Firefox and WebKit (Playwright builds) | `frontend/tests`, `frontend/e2e`, `.github/workflows/ci.yml` |
| Deployment | workflow, 404 page, hash routes, live-check script — **not confirmed online** (owner must enable Pages) | `docs/deployment.md` |

## 2. Status against the brief

| Requirement | Status | Note |
|---|---|---|
| Keep the 29 missions, IDs, saves, N1 data | **Kept** | protected by the digest guard |
| 31 new missions (A5–A8, D7–D12, M7–M12, C9–C14, O5–O10, N2–N4) | **Partly built — 8 of 31 (A5, A7, D7, D12, M11, M12, O5, O7), validated** | two exact circuit puzzles with Qiskit-computed targets and a proven-minimal par, and six missions built on the scientific engine (alarm triage by exact fault injection, a three-grid detection budget, two Monte-Carlo mitigation missions, two exact protection-optimisation missions); the other 23 are not built (`mission_catalog.md`, `new_mission_validation.md`). No placeholder is counted. |
| Quantum City 2046 world, six renamed districts | **Names applied; art partly** | the six names are in the data, map, UI and tests; premise and story frame rewritten for Quantum City 2046; per-district illustrated scenes beyond the existing banners are not built |
| Characters (Alex Morgan with name and avatar, Vega, Reed, Cruz, Chen, Cole, Q-OS) | **Built** | the cast replaced the old one; the player chooses a first name and one of six avatars on New Game (cosmetic only, separate storage key); Q-OS speaks in Q-PHONE |
| Redesigned main menu with animated city panorama | **Built** | animated SVG panorama, ten entries (Continue Game, New Game, Quick Demo, City Map, Circuit Lab, Challenge Mode, Scientific Sandbox, Quantum Codex, Settings, Credits) |
| 2.5D isometric interactive map (zoom, pan, markers, previews, filters) | **Not built** | |
| Living city restoration (Critical → Restored), save-backed, no re-farming | **Built, first version** | `src/restoration.ts`, shown on the map; per district and city-wide; derived from the save; `city_restoration_system.md` |
| 10-stage mission flow, mission screen standard | **Partly existing** | briefing → strategy → run → analysis → result exists; the cinematic stages and the HUD standard are not built |
| Six mini-games | **Labels and partial mechanics only** | each mission already names its play style (`miniGame()`), built on the existing workspaces; Quantum Tycoon, Command Center and Grid Defense as separate games are not built |
| Q-PHONE | **Built (first version)** | side panel with Messages (derived from the save, pre-written), Missions, City Map, Quantum Codex, Contacts, City Status, Research Log; Q-Wallet says City Tokens are not built |
| 10 career levels compatible with XP | **9 levels exist** | a tenth would be added without changing earlier thresholds |
| Quantum Credits vs City Tokens | **Credits exist per mission; City Tokens not built** | `game_economy.md` |
| Research contracts, side ops, research centre, Research Notebook with JSON/CSV export | **Not built** (Circuit Lab exists) | |
| Challenge Mode with local records only | **Partly built** | the screen exists; the Minimal Circuit Challenge is playable with local star records; the other five challenges are listed as not built; no leaderboard exists or is pretended |
| Cinematic Mission Passed / Failed with scientific reasons | **Partly existing** (result screen with reasons and performance summary) | |
| Per-region original audio | **Not built** (one original opening/menu track and effects exist) | |
| Quick Demo 2.0, Cinematic Showcase | **Quick Demo exists (6 missions)**; 2.0 and the showcase not built | |
| Modular architecture, lazy loading, performance | **Existing and measured** | `performance_phase6.md` |
| Save migration | **Existing** (`/1` → `/2`) | a `/3` schema would be needed for avatar/name/side-op state; not introduced |
| Scientific regression tests for the 29 missions | **Built (change detector)** | `scientific_regression_phase6.md` |
| New-mission validation for all 31 | **8 of 31 validated** | protocol written; the eight built missions pass it (`new_mission_validation.md`); 23 missions not built |
| Unit tests; Playwright on three engines; performance tests | **Existing**, extended this session | |
| 14 documents | **Written as honest designs/inventories** (this file and its 13 companions) | design documents are not features |
| Deployment (Pages, CI/CD, deep links, QR, README, save export) | **Built; not confirmed online** | `deployment.md` |

## 3. Architecture plan (not yet built)

* **Data**: keep `campaign.json` for the existing 29; add `campaign_p6.json` (or per-district files) generated by the same exporter with the same schema, loaded lazily per district. The loader merges by mission ID; saves keep working because IDs are stable. The digest guard grows to cover the new file.
* **World layer** (`src/world/`): districts, landmarks and character placement as data; the existing `restoration.ts` stays the single source of "how restored is the city".
* **Map**: a new `IsoMap` component (SVG, pointer/keyboard pan and zoom, marker layer) behind the existing `MapScreen`; the 2D map remains as the accessible fallback.
* **Q-PHONE / dialogue**: an overlay (`useUi().open("phone")`) reading local, pre-written message data; no network, no model call.
* **Mini-games**: shared mission shell (HUD / 60–75 % play area / controls) with the existing workspaces as the engines; each new game is a workspace that submits through the existing `store` actions so the scoring and save paths stay single.
* **Save**: schema `qta6.save/3` only when a field is truly needed; `validateProgress` already migrates and rejects unknown shapes.

## 3b. Update (second Phase VI iteration)

Built since the first version of this plan: the district names, the new cast and player profile, the animated main menu, Challenge Mode (first challenge), Q-PHONE, and the first two new missions (A5, A7). The suite that guards the 29 original missions is unchanged and unchanged in content. **Still not built:** 29 of the 31 new missions, the isometric map, the research notebook, the cinematic mission flow and the N1 six-stage cinematic, further mini-game shells, City Tokens, per-region audio, Quick Demo 2.0 and the Cinematic Showcase.

## 3c. Update (third Phase VI iteration)

Six more missions were built and validated on the scientific engine at the user's request (D7 Phantom Signal, D12 Operation Silent Circuit, M11 The Perfect Estimate, M12 Operation Lost Frequencies, O5 Hardware Shortage, O7 Efficient Factory), bringing the built total to **8 of 31**. They are optional side operations; the 29 original missions and A5/A7 are byte-identical (digest guard). **Still not built:** 23 of the 31 new missions (A6, A8, D8–D11, M7–M10, C9–C14, O6, O8–O10, N2–N4), the isometric map, the research notebook, the cinematic mission flow and the N1 six-stage cinematic, further mini-game shells, City Tokens, per-region audio, Quick Demo 2.0 and the Cinematic Showcase.

## 4. Order of work (each step ends green: type check, unit tests, digest guard, three-engine browser suites)

1. **VI-A** audit and plans (this and the companion documents) — *done*.
2. **VI-B** world/character data and renames behind a feature flag (no scientific change).
3. **VI-C** isometric map and Continue/menu panorama.
4. **VI-D** restoration extensions, Q-PHONE, dialogue.
5. **VI-E** new missions, **one at a time**: engine scenario → export → reference solution → solvability and failure-path checks → digest → unit and browser tests → catalogue status. Start with the ones that reuse existing engine code (D7, D12, M11, M12, O5, O7, O8, N4), end with C13 (needs union-find first).
6. **VI-F** N1 six-stage cinematic over the unchanged N1 data.
7. **VI-G** mini-game shells, economy, research centre and notebook export.
8. **VI-H** audio per region.
9. **VI-I** Quick Demo 2.0, showcase, performance and accessibility passes, final report.

## 5. Risks

* The brief's cast replaces the cast that the shipped story is written around: the replacement touches every briefing text (see `character_design.md`).
* New missions need engine runs that take real compute time; none may be faked to reach a count.
* A 60-mission `campaign.json` would be roughly twice today's 3.6 MB: load per district, not at start.
