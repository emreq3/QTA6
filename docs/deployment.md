# Deployment and public access (GitHub Pages)

Target address: **<https://emreq3.github.io/QTA6/>** (Quick Demo: <https://emreq3.github.io/QTA6/#/demo>).

**Status, stated plainly:** the game, the deployment workflow and the live-site check are in the repository and pass every test that can be run without the real URL. **The site is not confirmed online**, because two things are outside what the development environment can do:

1. GitHub Pages must be switched on **once by the repository owner** (the environment's GitHub access can neither change repository settings nor read the Pages settings; `has_pages` is `false` and the About "Website" field is empty at the time of writing).
2. The environment's network cannot reach `*.github.io`, so the published site could not be opened from here. The live check (`frontend/e2e/live_check.cjs`) is therefore wired to run **inside GitHub Actions after every deployment**, where it can.

Nothing in the README, the game or the submission files claims that the link works.

## Owner steps (about two minutes)

1. Repository → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Repository → **Actions → "Deploy static game (GitHub Pages)" → Run workflow** (branch `main`). This always attempts a deployment. When it finishes, the three **live check** jobs show whether the published site passes (opening, menu, deep links, reload, 404 page, data file, honest Sandbox, no failed request).
3. Optional, for automatic deployment of later pushes: the workflow asks the API whether Pages uses the workflow source; if that read is not allowed for the workflow token, set the repository variable **Settings → Secrets and variables → Actions → Variables → `PAGES_ENABLED` = `true`**. (Without it a later push still runs the whole gate and ends green with a notice; use *Run workflow* to publish.)
4. Repository main page → ⚙ next to **About** → **Website**: `https://emreq3.github.io/QTA6/` (tick *Use your GitHub Pages website*).
5. If the repository is under an organisation, the organisation must allow GitHub Pages and public sites for this repository.

## What the workflow does (`.github/workflows/pages.yml`)

On every push to `main`, and on demand (`workflow_dispatch`):

| Step | Fails the run when | Effect of a failure |
|---|---|---|
| `npm ci`, **type check** | a type error | nothing is deployed; the live version stays |
| **unit tests** (291 at the time of writing) | any test fails | same |
| **scientific regression guard** (`tests/scientific_regression.test.ts`) | the scientific content of any of the 29 missions, the credit prices, the engine test vectors or the state machine differ from the committed digests | same |
| **production build**, **`verify:dist`** | a missing entry point, asset, 404 page or `.nojekyll`; any absolute asset URL (which would break under `/QTA6/`); campaign data that does not parse or lacks a mission | same |
| Pages pre-check | never fails | if Pages is not enabled: the run ends **green with a notice**, nothing is deployed |
| `upload-pages-artifact`, `deploy-pages` | a deployment error | the previous deployment stays online (Pages switches atomically) |
| **live check**, Chromium, Firefox, WebKit (Playwright) | a check on the real URL fails | the run is **red** so it is noticed; there is no automatic rollback (the last good commit can be re-deployed with *Run workflow*) |

Deployments never run concurrently and a running deployment is never cancelled. The full CI (`ci.yml`: Python tests, the three-engine browser audits, Windows/macOS smoke) runs in parallel for the same push; the deployment does **not** wait for it, but the gate above contains the scientific regression guard and the whole unit suite.

## Static hosting details

* **Base path.** `vite.config.ts` uses `base: "./"`, so the same build works at `/QTA6/`, at a domain root and from a folder. `verify:dist` fails on any absolute asset URL.
* **No server routing needed.** The game uses *hash routes*; GitHub Pages only ever serves `index.html`. `public/404.html` is Pages' fallback for unknown paths: it shows a small page with a link back, and forwards known game paths (`/city`, `/demo`, `/lab`, `/codex`, `/mission/A1`, …) to the matching hash route.
* **Direct links** (they open the screen **after** the opening, which can be skipped; none of them bypasses an unlock rule):

| Link | Opens |
|---|---|
| `#/` | main menu |
| `#/city` (`#/map`, `#/play`, `#/continue`) | city map (campaign) |
| `#/demo` (`#/quick-demo`) | Quick Demo (its own save; the campaign save is untouched) |
| `#/lab` (`#/circuit-lab`) | Circuit Lab |
| `#/codex`, `#/codex/research` | Quantum Codex / research and benchmarks |
| `#/sandbox` | Scientific sandbox — which says it needs the Python API and is unavailable on static hosting |
| `#/settings`, `#/credits`, `#/share` | those screens |
| `#/mission/A1` | the briefing of a mission **if it is unlocked**; otherwise the city map with "Mission X is locked" |

  The address bar follows the game (replaceState, no extra history entries), so *reload* returns to the same screen.
* **Backend.** None. The campaign replays results precomputed by the Python engine. The Sandbox probes for an API only on `localhost`; on any other host it is *disabled* and says so.
* **Saves.** Browser `localStorage` only (`qta6.save`, `qta6.demo.save`, `qta6.lab`): automatic, restored by **Continue**. *Settings → Save file* downloads/loads a validated JSON backup (merge or replace) for another browser or device. No account, no cloud sync, and no claim of either.

## Sharing

* In game: **Share Game** (main menu, `#/share`) shows the link and the Quick Demo link with copy buttons, the system share sheet where available, and both QR codes.
* Files: `frontend/public/brand/qr-game.{svg,png}` and `qr-demo.{svg,png}`, generated by `scripts/make_qr.py` and **decoded again** (PNG directly, SVG after rasterising) to exactly the URLs they represent; the decoded values are in `results/deployment/qr_verification.json`.

## Performance

| Item | Measured |
|---|---|
| entry JavaScript + CSS | 141 kB gzip (the title screen needs no mission data) |
| campaign data (`data/campaign.json`) | 3.61 MB raw, **181 kB** gzip (GitHub Pages compresses text responses); loaded once at start, in parallel with the opening |
| lazy chunks | mission workspace, Codex, Sandbox, Settings, Credits, Circuit Lab, KaTeX: loaded on first use or warmed when idle; a chunk that stalls ends in a message with a *Reload* button instead of an endless "Loading…" |
| the opening's loading bar | never ahead of the real loading: the percentage shown is the smaller of the sequence's progress and the share of finished real tasks (data, fonts, screens, formulas) |

**Not done, on purpose:** a service worker / PWA (an offline cache with a stale-version risk is a worse default than a normal cached static site), and splitting `campaign.json` per district (181 kB gzip does not justify the added loading states; revisit if the 60-mission design is ever built).

## What was verified, and how

| Check | Where | Result |
|---|---|---|
| unit, regression, routing, save-file, lazy-chunk tests | `npm test` | all pass (see the final report for the count at the published commit) |
| `verify:dist` | `npm run verify:dist` | OK |
| 24 production checks against a **real local socket server with GitHub-Pages semantics** (served under `/QTA6/`, unknown path → `404.html` with status 404) | `node e2e/live_check.cjs --serve`, Chromium, Firefox, WebKit | 24/24 in all three: `results/deployment/live_check_local_*.json` |
| the same 24 checks with the **real URL's requests answered from `dist/`** (Playwright route interception, incl. the 404 forwarding) | `node e2e/live_check.cjs <url> --simulate` | 24/24 in all three: `results/deployment/live_check_simulated_*.json` |
| the **real URL** | `node e2e/live_check.cjs https://emreq3.github.io/QTA6/` | **not run from here** (network); runs in Actions after each deployment |

Playwright's WebKit is an engine build, not Safari.

## A bug the production check found (fixed)

While running the check in WebKit and Firefox, a deep link to a lazily loaded screen (`#/sandbox`) sometimes stayed on "Loading…" for ever (7 of 10 runs in WebKit with intercepted requests; 1 of about 15 in Firefox on a real socket). First attributed to the test method, it was a **real, older race in `src/screens/lazy.tsx`**: the chunk could finish between the render of the placeholder and the run of its effect, and an effect that found the screen already loaded returned without re-rendering. Deep links made it likelier (the screen opens right when the warm-up chunks finish). Fixed (the effect now re-renders in that case), covered by a unit test that fails without the fix (`tests/lazy_slow.test.tsx`), and the production check now also verifies that each deep link's **content** appears. After the fix: 0 of 10 in the WebKit case that failed 7 of 10 times, and 24/24 in all six engine/mode combinations.

## Known limitations

* Not confirmed online until the owner enables Pages and the *live check* jobs pass.
* No automatic rollback after a failed live check; the previous good version can be re-published by running the workflow on the last good commit.
* The deployment gate does not include the three-engine browser audits (they run in `ci.yml`, in parallel); the live check does cover the published site in all three engines.
* Pages' own caching: after a deployment the CDN may serve the previous version for a few minutes (the live-check job waits for HTTP 200 only, not for the new version's identity).

---

# Appendix — earlier preparation, kept from the previous version of this document

## What was prepared before the public-access work

* **Static build** — `cd frontend && npm ci && npm run build` writes `frontend/dist/` (≈ 4.7 MB raw, 0.74 MB gzip). `vite.config.ts` uses `base: "./"`, `index.html` references assets relatively, the campaign is fetched from `data/campaign.json`
  (no leading slash), the favicon and bundled fonts are relative; nothing assumes hosting at `/`. (Since this section was first written the game gained hash routes, see above; reloads and deep paths are still not an issue because the server only ever serves `index.html`.) Research links in the Codex are absolute GitHub URLs (the `research/` folder is not deployed).
* **Works without FastAPI** — the 29-mission campaign is fully static. The API is probed only when the **Sandbox is opened**, and only on `localhost`/`127.0.0.1` (playing never makes an `/api/` request: unit-tested); on other hosts (github.io) no request is made and the sandbox explains how to run the API locally and lets the player type its address (`http://127.0.0.1:8000`).
  The API allows the Pages origin and answers Chrome's private-network preflight so a hosted page can use a sandbox the player runs locally (`test_cors_allows_the_local_dev_and_pages_origins_only…`).
* **Verified under a sub-path** — `frontend/e2e/subpath.cjs` serves `dist` at `/QTA6/` from a non-local host name, with 404 for everything outside the prefix: A1 is played, the page reloaded, fonts loaded; **0 requests outside the prefix, 0 failed requests, 0 page errors**.
* **Offline use after the build** — no external font, image, script or analytics request exists; the whole game (intro, art, audio, campaign) is served from the same origin. It is not a PWA (no service worker), so a cold start still needs the files from a server or `file` copy of the folder behind a static server.
* **Workflows** — `.github/workflows/ci.yml` (Python tests + smoke benchmark + schema-validated export; frontend type check + tests + build; **browser** job with all Playwright audits) is separate from `.github/workflows/pages.yml`, which now also runs the scientific regression guard and `verify:dist`, publishes only that validated build and checks the published site (see above).


## Local equivalents

```bash
cd frontend && npm ci && npm run build && npm run preview     # production build on http://127.0.0.1:4173/
node e2e/subpath.cjs                                            # sub-path simulation (needs `npm run build` first)
```

## Portable archive and notebook (the fallbacks that exist today)

* `python scripts/make_release.py` packs `frontend/dist` into `release/QTA6-v1.0-static.zip` (about 790 kB, 44 files; deterministic: the same build gives the same SHA-256) with `START_HERE.txt`, a stdlib `serve.py`, `THIRD_PARTY_NOTICES.txt` (KaTeX, React, the four font families) and `VERSION.txt` (source commit). The verified copy is committed as `submission/release/QTA6-v1.0-static.zip` with its `.sha256`.
* Extract, then `python3 -m http.server 8080` (Windows `py -m http.server 8080`) and open <http://localhost:8080/>. **Opening `index.html` directly from disk (`file://`) does not work**: the app loads its data with `fetch` and its code as ES modules, which browsers refuse for `file://` origins (see `phase5_release_validation.md` for the observed behaviour). The page also runs from a sub-path.
* It was extracted into an empty directory, served with the documented command and played in real browsers: `phase5_release_validation.md`.
* No GitHub Release is published (creating one needs repository-write permissions this session does not have); the archive lives in the repository.
* Runnable fallback without a browser: `notebooks/qta6_scientific_demo.ipynb`.
