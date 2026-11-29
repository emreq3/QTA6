# Phase VI and public-access work — final report

Written at the end of the session that built the deployment infrastructure and the first Phase VI slice. **Phase VI as a whole is not complete, and this report says exactly what is and is not.** Priority order of the brief kept throughout: scientific accuracy > keep the working game > gameplay > city/story > new missions > visuals > cosmetics.

## 1. Headline

| | |
|---|---|
| Missions in the game | **31 after the second iteration** (29 story missions, unchanged and protected by a digest guard, plus the optional side operations A5 and A7). At the end of the first iteration it was 29 and 0 of the 31 new missions existed; see the update at the end of this report. |
| Phase VI features built | first iteration: derived **city restoration**. Second iteration: district names, new cast and player profile, animated menu, Q-PHONE, Challenge Mode (first challenge), A5 and A7. **Not built:** the isometric map, mini-game shells, research centre with export, N1 cinematic, per-region audio, City Tokens, the other 29 new missions (see the update at the end) |
| Public access | workflow, 404 page, hash deep links, live-check, share screen, QR codes, save export/import, README landing page: **built and tested offline** |
| Live URL | <https://emreq3.github.io/quantumgrad/> — **not confirmed online.** Pages must be enabled by the repository owner (`docs/deployment.md`); the environment cannot reach `*.github.io`, so **no test against the real URL was possible from here** |
| The ambiguous opening sentence | interpreted as "the loading bar must not be a fake 4 × 25 % animation": the displayed percentage is now the **smaller of the sequence's progress and the share of real tasks finished**, with four segments kept. If something else was meant, say so |

## 2. What was built

1. **Hash routes and deep links** (`src/routing.ts`, `App.tsx`): `#/city`, `#/demo`, `#/lab`, `#/codex[/research]`, `#/sandbox`, `#/settings`, `#/credits`, `#/share`, `#/mission/<ID>`; applied after the opening; a mission link never bypasses the unlock rules; the Quick Demo keeps its own save; the address follows the game without extra history entries; reload returns to the same screen. `public/404.html` forwards known paths and otherwise shows a friendly page. 9 tests.
2. **Pages workflow** (`.github/workflows/pages.yml`): type check, all unit tests, the scientific regression guard on its own, build, `verify:dist`, Pages pre-check, deploy, then three-engine live check of the published URL. Failing gates deploy nothing; the live version stays. `workflow_dispatch` supported. `ci.yml` also runs `verify:dist`.
3. **Scientific regression guard** (`tests/scientific_regression.test.ts` + golden digests of the 29 missions, prices, test vectors, state machine, plus structural checks). A change detector, not a proof; says so.
4. **Save export/import** (`src/saveFile.ts`, Settings): download a JSON backup; load with strict validation, a preview with numbers and merge/replace; unknown fields are dropped; campaign and demo saves are separate. 12 tests including Share.
5. **Share Game** (menu, `#/share`): link and Quick Demo link with copy, system share sheet where available, QR codes.
6. **QR codes** (`scripts/make_qr.py`): PNG and SVG for the game and the Quick Demo; **all four decoded again** to exactly the intended URLs (`results/deployment/qr_verification.json`).
7. **Loading honesty**: the opening's percentage never runs ahead of the real loading; a lazily loaded screen that stalls ends in a message with a Reload button after 12 s; and a real race that could leave such a screen on "Loading…" for ever is fixed. The opening's skip listeners now attach in a layout effect (a key pressed in the first frames could be lost on a busy page).
8. **City restoration** (`src/restoration.ts`): derived from the save, 70 points per solved mission + 10 per star, Critical / Stabilizing / Recovery / Restored.
9. **README** rewritten as a landing page (logo, play links with an honest live-status box, CI badge only, districts, QR codes, screenshots, science, AI disclosure, team placeholder) and **14 documents**: this report and `phase6_master_plan`, `world_design`, `character_design`, `narrative_design` (appended), `mission_catalog`, `new_mission_validation`, `city_restoration_system`, `game_economy`, `gameplay_mechanics`, `scientific_regression_phase6`, `performance_phase6`, `accessibility_phase6`, `known_limitations` (appended) — plus `deployment.md` (rewritten, previous content kept as an appendix).

## 3. Results (verified at commit `ced1724`; later commits change documentation, results and the release archive only)

| Check | Result |
|---|---|
| type check | clean |
| unit tests | **291 passed** (23 files) |
| scientific regression guard | passes: 29 missions, digests unchanged |
| production build + `verify:dist` | OK: 46 files, 4.82 MB; entry JS+CSS 142 kB gzip; `campaign.json` 3.61 MB raw / 181 kB gzip |
| browser audits, 12 suites each (campaign, demo, opening, n1_paths, math, keyboard, responsive, a11y, a11y_tree, audio, subpath, live_check), in a **clean room** (fresh clone, empty directory, `npm ci`) | **Chromium 12/12, Firefox 12/12, WebKit 12/12** (Playwright builds; WebKit is not Safari). Pytest 283 passed, smoke benchmark, schema export and notebook pass in the same run (`docs/phase5_release_validation.md`) |
| production check (24 checks) against a local socket server with GitHub-Pages semantics | Chromium, Firefox, WebKit all 24/24 (`results/deployment/live_check_local_*.json`) |
| same 24 checks with the real URL's requests answered from `dist/` | Chromium, Firefox, WebKit all 24/24 (`results/deployment/live_check_simulated_*.json`) |
| **a bug found by these checks, fixed** | a lazily loaded screen could stay on "Loading…" for ever when its chunk finished between render and effect (`src/screens/lazy.tsx`, an older race that deep links made likelier: 7 of 10 runs in WebKit, about 1 of 15 in Firefox before the fix; 0 of 10 and 24/24 after). Initially I wrongly blamed Playwright's request interception for the WebKit failures; the unit test that reproduces the race (`tests/lazy_slow.test.tsx`) shows that was wrong. |
| **real URL** | **not tested** (network); runs in Actions after each deployment |
| GitHub CI at `ced1724` | all seven jobs green (Python, frontend, three-engine browser audits, Windows and macOS smoke); *Deploy static game* passes its gate and skips the deployment (Pages not enabled) |
| release archive | rebuilt from the clean-room checkout of `ced1724` (sha256 `a23e6f3c…a66235`), extracted into an empty directory: 24/24 production checks in three engines; opening, Quick Demo and all 29 missions pass in three engines |

## 4. Not done (explicit)

* **Phase VI proper**: the 31 new missions (each needs engine runs, a reference solution, solvability/failure checks and digests — `new_mission_validation.md`); the six renamed districts and Quantum City 2046 in the UI; the new cast and player name/avatar; the redesigned panorama menu; the 2.5D isometric map with zoom/pan/markers/filters; Q-PHONE; separate mini-game shells (the six play styles exist as the existing workspaces); Quantum Tycoon / Command Center as new games; research contracts, side ops, research centre and Notebook export; City Tokens and the economy extensions; a tenth level; Challenge Mode records; the N1 six-stage cinematic; per-region audio; Quick Demo 2.0 and the Cinematic Showcase; save schema `/3`.
* **Live deployment**: enabling Pages, setting the About "Website" field, any test on the real URL, production screenshots of the live site.
* **Human checks** (unchanged): no human playtest, no screen-reader or physical-device test, no human listening review.
* The **demo video, write-up and presentation** were produced before these changes and show the earlier build; the release archive and the three new screenshots (local build) are current. `submission/release_manifest.json` names the commit it was verified at.
* **A branch I did not create**, `release-1.0-mnoxu` (20 commits by another contributor, "Release 1.0 submission materials … Circuit Workshop and crisis mode"), appeared on the remote during this session. I did not merge, rebase or modify it; whether its materials replace or complement those on `main` is the team's decision.

## 5. What the owner has to do

1. Settings → Pages → Source: **GitHub Actions**; Actions → **Run workflow** (`docs/deployment.md`). Read the three *live check* jobs.
2. About → Website: `https://emreq3.github.io/quantumgrad/`.
3. Decide about the cast (`character_design.md`) and whether Phase VI should continue (`phase6_master_plan.md` §4 gives the order).
4. Unchanged from before: team member names and contributions (not invented here), a licence (not chosen), and the form is not submitted by the assistant.
5. Commit `f952faf` carries the wrong author identity (a past mistake, disclosed); it can only be fixed by rewriting history, which was not done without authorisation.

---

# Update: second Phase VI iteration

The first iteration (above) built the deployment infrastructure and the derived restoration. This iteration built real Phase VI content; what follows replaces any older statement above that says these things were not built.

## Built (and verified)

| Item | What exists | Evidence |
|---|---|---|
| Six district names | Ocean District, Neon Heights, Sunset Keys, Crystal Heights, Circuit Harbor, Nexus Downtown in the data, map, UI, tests; IDs and saves unchanged | unit and browser tests |
| New cast and player profile | Dr. Elena Vega, Marcus Reed, Dr. Naomi Chen, Dr. Adrian Cole, Sofia Cruz, Q-OS; the player is Alex Morgan by default and picks a first name and one of six avatars on New Game (separate storage key, cosmetic, a test shows the save is unchanged) | `tests/phase6_ui.test.tsx`, `tests/content.test.ts` |
| Animated main menu | SVG panorama (ocean, beach, palms, Art Deco, towers, bridge, clouds, sunset, NEXUS-1 beacon), ten entries, reduced motion respected | screenshots, a11y audit |
| Q-PHONE | Messages (derived from the save, pre-written, typeset), Missions, City Map, Quantum Codex, Contacts, City Status, Research Log; Q-Wallet is an honest stub | unit tests, a11y audit |
| Challenge Mode | screen with local records; Minimal Circuit Challenge playable; five others listed as not built; no leaderboard | unit tests |
| **Two new missions, A5 Spin the Sphere and A7 Quantum Link** | exact circuit puzzles; targets, reference solutions and **par** computed with Qiskit and an exhaustive search; the browser checks the player's circuit with an exact state-vector simulation; both are optional side operations; the 29 original missions are byte-for-byte unchanged | `tests/physics/test_puzzles.py` (independent NumPy minimality proof), `frontend/tests/puzzle.test.tsx` (replays the Qiskit solutions in the browser simulator and repeats the minimality search), the 31-mission browser playthrough |

## Not built (unchanged and explicit)

**29 of the 31 new missions** (A6, A8, D7–D12, M7–M12, C9–C14, O5–O10, N2–N4), the isometric map with zoom and pan, the 10-stage cinematic mission flow, the six separate mini-game shells, the N1 six-stage cinematic, the research notebook with export, City Tokens and the wider economy, a tenth level, per-region audio, Quick Demo 2.0 and the Cinematic Showcase, an update of the demo video and write-up to the new build, a measured 60-FPS claim, and any human test.

## Things found along the way

* A fresh `qta6 export` does not reproduce the committed campaign byte for byte (provenance stamps; the outcomes of C6 and N1 differ), so the campaign was **not regenerated**; the new missions are appended by a script that refuses to change any original mission. Reproducible export is open work (`known_limitations.md`).
* Earlier colour-contrast numbers from the accessibility audit were partly artefacts of measuring during a fade-in (`accessibility_phase6.md`).
* The Python solvability audit models the 29 story missions; the puzzle missions are verified by their own test.

## Verification of the second iteration (commit `1c0f04d`; later commits change tests, documents, results and the archive only)

| Check | Result |
|---|---|
| unit tests | **310 passed** (25 files) |
| Python tests | **290 passed**, including the independent re-derivation of the A5/A7 data with Qiskit and a NumPy exhaustive proof that par is the true minimum |
| scientific regression guard | the 29 original digests unchanged; A5 and A7 recorded separately |
| browser suites in a clean room (12 each) | Chromium 12/12, Firefox 12/12, WebKit 12/12 (Playwright builds; WebKit is not Safari); the campaign playthrough plays **31 missions** |
| release archive (sha256 `5af0c469…e28cf12`), extracted into an empty directory | 24/24 production checks and the opening, Quick Demo and 31-mission playthrough in the three engines |
| GitHub CI | `1c0f04d`: all jobs green except the macOS smoke job (a bit-exact comparison with a fresh Qiskit build that differs in floating-point details on that platform); fixed in `f6741c7`, whose CI is the reference |
| live URL | still not confirmed (Pages not enabled by the owner; the sandbox cannot reach `*.github.io`) |
