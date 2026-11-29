# Submission package

One coherent package for the QuantumGrad Qiskit Fall Fest 2026 entry (Beyond track). **Start with [`SUBMIT_THIS.md`](SUBMIT_THIS.md)**: it lists the verified form fields, which link to enter, the published game links and the checks only the team can do.

| File | What it is |
|---|---|
| [`SUBMIT_THIS.md`](SUBMIT_THIS.md) | exact form answers, link decision, owner actions |
| [`project_writeup.md`](project_writeup.md) / [`.pdf`](project_writeup.pdf) / [`.tex`](project_writeup.tex) | the short write-up (the `.tex` is pandoc-generated and not compiled) |
| [`presentation/`](presentation) | seven-slide deck (`.pptx` and a PDF export), built from the real screenshots and benchmark data |
| [`demo/QTA6_walkthrough.mp4`](demo/QTA6_walkthrough.mp4) | current full walkthrough (2 min 44 s, captioned, silent): updated interface, Quick Demo missions D1/M2/C3/N1, Crisis Mode, Fault Lab, Circuit Lab, Codex |
| [`demo/QTA6_teaser.mp4`](demo/QTA6_teaser.mp4) | current short trailer: English captions, original game music, real production footage; [watch online](https://emreq3.github.io/QTA6/video.html) |
| [`demo/QTA6_demo.mp4`](demo/QTA6_demo.mp4) | archival scripted, silent recording, also present on mnoxu-features (2 min 8 s; older UI) |
| [`release/`](release) | `QTA6-v1.0-static.zip` (the playable game, no install) and its SHA-256 |
| [`screenshots/`](screenshots), [`figures/`](figures) | the images used by the write-up (the full set is in `../docs/screenshots/current/`) |
| [`release_manifest.json`](release_manifest.json) | historical package inventory and verification commit; current trailer checksums are in `demo/QTA6_teaser.json` |

The runnable notebook is [`../notebooks/qta6_scientific_demo.ipynb`](../notebooks/qta6_scientific_demo.ipynb). Rebuild commands: `python scripts/build_writeup.py`, `python scripts/build_presentation.py`, `node frontend/e2e/record_demo.cjs`, `python scripts/make_release.py`, `python scripts/make_notebook.py --execute`, `python scripts/make_manifest.py`.

## Development Team — GTU QOS GAMES

**QTA6: Quantum City — Created by GTU QOS GAMES**

Developers and creators:

- Emre Yücel
- Atakan Berkan Karadeniz
- Mert Efe Sakaroğlu
- Kadir Korkut

**Gebze Technical University — Department of Physics, Türkiye**

Developed for the **QuantumGrad Qiskit Fall Fest 2026 — McGill University Advanced Challenge**.

The four members are credited collectively; no undocumented individual role allocation is implied.

## Contributions and AI assistance

An AI coding assistant contributed substantially to software implementation, procedural SVG artwork, Web Audio sound synthesis, debugging, documentation, test automation, and execution of numerical and browser-based validation. The team provided the game concept, creative direction, narrative and mission goals, UI/UX decisions, technical requirements, and project management. AI-assisted checks support reproducibility but do not constitute independent scientific peer review or establish educational effectiveness. No quantum-hardware execution is reported. Detailed attribution, evidence limits, and the historical assistance record are documented in [AI Assistance](../docs/ai_assistance.md).

The release ZIP and original `QTA6_demo.mp4` remain historical artifacts. The separate `QTA6_teaser.mp4` shows the current integrated build. The report and presentation are refreshed for this documentation revision; the release ZIP is not silently replaced.
