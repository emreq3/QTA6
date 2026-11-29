# Documentation and team-credit revision — 29 November 2026

This revision prepares the competition showcase without committing, pushing or changing Git identity. The project owner's supplied attribution confirms collective contributions to concept, creative direction, gameplay, universe/story, scientific mission goals, UI/UX, technical requirements, project management and final decisions. It does not establish independent human code/methodology authorship or independent scientific peer review. Individual responsibilities were not invented.

## Deliverables

- README: the requested project, play, preview, catalogue, science, results, architecture, validation, team, AI and references sections; 37 individually listed source-backed missions; six demo IDs checked in `engine.ts`.
- Four owner-supplied developer/creator names, Turkish characters intact, in README, Credits, the Markdown/PDF/LaTeX report, seven-slide PPTX/PDF presentation and submission instructions.
- Short current AI statement with a separate eight-area contribution table; original phase history retained in `ai_assistance_history.md`.
- Twelve unique current production screenshots with capture metadata and SHA-256 hashes. Showcase progress is explicitly seeded to unlock screens; workspace results are executed through real UI drivers. They are local captures, not claimed live-site captures. Historical screenshots/video/release ZIP remain archival.
- Current repository/game/demo links and QR verification. Outdated "Pages is not enabled" statements removed from current README/deployment/submission instructions. The published workflow [46274137998](https://github.com/emreq3/QTA6/actions/runs/46274137998) succeeded, including three browser live checks covering game and demo navigation. Direct github.io HTTP requests remain blocked by the workspace network policy; no new local HTTP success is claimed.

## Validation

- Current full Python suite: **330 passed, 1 existing Starlette/httpx deprecation warning**.
- Current full frontend suite: **326 passed in 26 files**.
- Production TypeScript/Vite build and `verify:dist`: passed.
- Credits browser capture asserted all four names; current screenshot set completed successfully.
- Four QR files (game/demo PNG and rasterised SVG): decoded to exactly the requested URLs.
- `python scripts/verify_documentation.py`: source catalogue/district/type/objective checks, demo IDs, names, relative documentation links, screenshot hashes, unchanged report scientific-method/results sections and unchanged scientific source/data/workflows.
- Report and deck PDFs rendered to images for visual review; team names checked through PDF text extraction. Seven-slide HTML companion checked for text-box overflow. Selected layout issues (oversized report logo and two deck captions) were corrected before final output.

## Reproduction and limitations

`python scripts/build_writeup.py --pytest 330 --vitest 326` uses pandoc and headless Chromium, producing the report PDF and standalone LaTeX source. The LaTeX source is not compiled. The PDF helper now serves HTML over localhost because this cloud browser blocks `file://`; TLS or browser security settings were not disabled.

`python scripts/build_presentation.py` generates the seven-slide PPTX with current captures and logo. `python scripts/export_presentation_html.py` generates an HTML companion from its simple text/picture/rectangle shapes; `node frontend/e2e/pdf.cjs submission/presentation/QTA6_presentation.html submission/presentation/QTA6_presentation.pdf` prints the PDF. **This is an HTML companion rendering, not a native PowerPoint PDF export**; the editable PPTX should be checked in the team's presentation software before submission. `python-pptx` is a tooling dependency, not a new game dependency.

This machine used system Chromium through the existing local preload `/workspace/migration-tools/system-chromium.cjs`; CI retains its own Playwright browser installation. No new full Firefox/WebKit UI run, independent human scientific review, hardware execution, listening study or user study is claimed. Existing published three-engine evidence is distinguished from current local checks.

Python metadata declares Apache-2.0 while historical asset documentation says no repository-wide licence was selected and no standalone LICENSE exists. This conflict is reported for owner review; no licence is selected or removed here. Scientific numbers are retained from recorded benchmarks with negative results and caveats. The old static archive is deliberately not presented as the updated UI.

The refreshed submission manifest records prepared/uncommitted state, not a new verified commit. No competition form is submitted. The team must confirm registration/leader/email, review the attribution and licensing issue, and perform the final submission itself.

## Commit/push (owner only)

```bash
cd /workspace/QTA6
python scripts/verify_documentation.py
git diff --check
git status --short
git add .
git diff --cached --stat
git commit -m "Update QTA6 competition showcase and GTU QOS GAMES credits"
git push origin HEAD:main
```
