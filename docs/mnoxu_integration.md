# mnoxu feature integration

Feature source: `mnoxu-features` at `50ab48d9cbbe045f2cbc28b30f5a229547ae0714` (author mnoxu). Current-game base: `558203f413ba64769df6c75889f4d737328c0679`. Both histories are preserved by a normal merge; no force push, branch replacement or Git identity change is used.

## Added capabilities

- Eight story missions: **A8 Circuit Workshop, A9 Decoherence Control Room, M7 Coherent Build-up, M8 PEC Budget, C9 Decoder Duel, C10 Ambiguous Syndrome, C11 Correlations Matter, C12 Twin Errors**. The original 37 missions are retained: **37 story + 8 optional = 45**, across the same six districts.
- **70 additional verified variants over 14 missions**. Original Quick Demo scenarios and separate demo saves remain. The lesson-link builder shares a particular mission/variant/sample without changing campaign progress.
- Interactive **Fault Lab** and residual-operator comparison explain error propagation, syndrome detection and logical versus stabilizer corrections.
- **Crisis Mode**, with four rounds of resource coupling, noise drift and calibration decisions; independent records. The imported code included the screen but not a usable entry in the current menu: main-menu and city-map buttons were added, and are tested through the real UI.
- Scientific Sandbox charts, comparisons and exports; the optional live API remains a prerequisite on local installations. GitHub Pages does not run Python.
- New grading: missed goals score 0; passing plans score 60–100 by efficiency. Goal counts, measured conditions and resource usage are displayed separately. Existing save records and historical best scores are retained rather than reset or retroactively regraded.
- Per-mission Python models, generated TypeScript/JSON Schema, browser validation, added scientific tests and a manual data-regeneration workflow.

## Preserved current-game work

The **intro component, original portraits/backdrops/math overlays, soundtrack sources, team names and current AI statement are byte-unchanged** from the current-game base. The cinematic CSS block is preserved verbatim. The 2.5-second GTU QOS GAMES ident, original scientist order, single quarter-progress track and immediate Skip Intro remain. The current metric-label isolation, equal-height boxes and narrow-screen circuit/fieldset fixes are retained.

The feature branch was based on the original migration, so its old intro, empty team list and old `.ml` label collision were not substituted for the current game. The main-side CSS and new feature styles were combined; panel/select/fieldset sizing and touch-sized horizontally scrollable circuit controls are preserved. The package's existing Apache-2.0 metadata was not removed as an unrelated feature change; the previously documented repository-wide licensing discrepancy remains for owner review.

## Scientific evidence

- **5 protected baseline benchmark files / 15,923 leaves: 0 differences** (`compare_results.py HEAD --benchmarks-only` before the integration commit).
- **766 selected physical outcome fields** on original mission/action IDs compared. In O5/O7, 125 exact scalar comparisons differ at floating-point roundoff scale, maximum absolute difference **5.33e-15**. All comparisons pass relative/absolute tolerance **1e-12**. Configurations and circuit gates were retained; no meaningful selected physical difference was found. This check does not claim that grading, text, metadata or new tasks are unchanged.
- The feature branch's campaign golden digests are retained and tested; no assertion or golden file was regenerated merely to obtain a pass.
- Simulation/model limits remain explicit. Toy PEC/twirling and decoder cost models are not quantum-hardware demonstrations. No hardware run or human user study is claimed.

## Validation and initial failures

- Full Python suite: **393 passed**, one existing Starlette/httpx deprecation warning.
- Full frontend suite: **356 passed in 33 files**, including two new Crisis entry/save-isolation tests.
- Generated contract check, TypeScript/Vite build and `verify:dist`: passed; **45 missions**, 54 distribution files, approximately 9.06 MB.
- Fresh-save campaign: **45/45** complete; **157** scanned states, no raw LaTeX and no console errors.
- Final production layout/chart audit: **954 states, 0 problems** across 640×360, 1280×720, 1920×1080, 2560×1440, 3840×2160 and 360×800. SVG labels and paths were also checked for clipping and non-finite coordinates. Feature/intro results are stored in `results/integration/`.
- Intro: **187 checks passed**, including every skip point, fixed quarter-progress track, reduced-motion support and save preservation. Original music lifecycle passed. Pages-like `/QTA6/` loading/deep links passed locally (24 recorded checks, with the plain-path forwarding check explicitly deferred to the public host).
- Dedicated math audit: **66 states / 339 KaTeX renderings**, no raw LaTeX, rendering errors or overflow. Quick Demo **6/6**, final-mission failure/retry/success paths, keyboard play and 21 structural accessibility states passed.
- Live local Sandbox: four correction points with two seeds each, Wilson intervals, persisted comparisons and CSV/JSON/SVG downloads passed; SVG label bounds and finite paths verified at six resolutions. This is a real local Python API test, not a claim that Python runs on Pages.
- Responsive sweep: **200 screen/viewport combinations at ten sizes**, including 320-pixel-wide phones: no overflow. New Crisis/A8/C11 accessibility scans: **6 states, no violations**.
- Accessibility scan: **68 states**; the unchanged intro has an existing `aria-label` on a generic `.opening-gallery` div, flagged in both viewport checks. The intro is deliberately left unchanged as requested. Small lattice touch targets are recorded separately by the structural audit; these checks are not a WCAG conformance claim.
- Crisis solver plan played through the actual UI; Fault Lab propagation interacted with; layouts/metrics/raw LaTeX checked at six resolutions; campaign save unchanged. Lesson links passed for a fresh player and an existing-save player on the same verified variant.

Initial failures and final successful runs are retained in [`results/integration/logs/`](../results/integration/logs/). The imported metadata test expected removal of the existing licence field; it now explicitly tests preservation of main's metadata. An existing menu test expected exactly ten buttons; it now requires the original entries plus Crisis Mode. The new test initially used Playwright's `exact` option with React Testing Library; TypeScript correctly rejected it. The unsupported option was removed while retaining name assertions. That failed build left an older distribution, explaining the first Crisis entry timeout. Final browser tests use a stable copied production directory on a separate local HTTP server so builds cannot replace assets during an audit. The inherited accessibility/responsive/performance/screenshot fixtures assumed exactly 28 completed story missions before N1; they now derive the prerequisite fixture from all current story IDs except N1. The first accessibility run exposed the stale locked-mission fixture. The first interrupted intro/navigation runs and failed feature log are recorded separately; they are not presented as passing.

## Delivery

Current game and scientific features run as static assets on the existing `/QTA6/` Pages path. The CI browser matrix retains the intro/UI audits and includes lesson-link and integration-feature checks. The manual regeneration workflow exports artifacts without deploying or pushing by itself. Historical friend-branch validation counts and old screenshots remain clearly distinguished from this integrated release.

GitHub Pages deployment and post-publication checks are recorded in Actions for the integration commit. Local validation alone does not establish publication. The merge uses the existing user Git identity, no automatic co-author trailer and no force push.
