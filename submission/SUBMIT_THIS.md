# SUBMIT THIS — QuantumGrad Qiskit Fall Fest 2026 · QTA6

**Deadline: 29 November 2026, 17:00 CET.** One entry per team. This file was checked against the live official pages on **28 November 2026**; the form was **not** submitted by the assistant and must be submitted by the team.

Official sources read for this file: the hackathon page (`quantumgrad.com/qiskit-fall-fest-2026/hackathon`), the terms page (`…/terms`), the event repository (`github.com/quantumgrad/Qiskit-Fall-Fest-2026`) and the submission form itself.

## 1. The form (verified field list)

Form: <https://docs.google.com/forms/d/e/1FAIpQLSdvtExSVxlkk_BC-Bdo_ZRzVP6OnC9hNToVfChGa-s1c9EXYg/viewform> — "QuantumGrad Qiskit Fall Fest 2026 Hackathon Project Submission". Its own instructions: *submit one entry per team by November 29, 2026 at 17:00 CET; the public repository should include a README with the problem, quantum approach, how to run the project and what you would do next; if you used AI assistance, describe it in the README; include a short demo or a notebook that runs end to end.*

| # | Field (exact label) | Required | What to enter |
|---|---|---|---|
| 0 | Your email (collected by the form) | yes | **Team input required** — the team leader's real address |
| 1 | Which track are you entering? | yes | **Beyond** |
| 2 | Team name | yes | **GTU QOS GAMES** (owner-supplied name; confirm it matches registration) |
| 3 | Team leader name | yes | **Team input required** — the leader's real name |
| 4 | Public project repository URL | yes | `https://github.com/emreq3/QTA6` |
| 5 | Demo or working notebook URL | yes | see §2 — one link, decided by a rule that needs nothing but a browser |

The developers and creators are **Emre Yücel, Atakan Berkan Karadeniz, Mert Efe Sakaroğlu and Kadir Korkut**, GTU QOS GAMES, **Gebze Technical University — Department of Physics, Türkiye**. The leader and email must still be entered by the team; neither is inferred from Git identity.

## 2. Submission links and deployment evidence

- Public repository: https://github.com/emreq3/QTA6
- Playable game: https://emreq3.github.io/QTA6/
- Six-mission Quick Demo: https://emreq3.github.io/QTA6/#/demo
- Executed notebook fallback: https://github.com/emreq3/QTA6/blob/main/notebooks/qta6_scientific_demo.ipynb

Pages is enabled: deployment and its three-engine live checks completed successfully in [the UI release workflow](https://github.com/emreq3/QTA6/actions/runs/46274137998). The documentation workspace cannot directly fetch github.io due to its network policy; use the recorded run as deployment evidence and check the links from the judges' network before submission. No claim that Pages is still unconfigured is current. This revision is prepared locally and must be committed/pushed by the owner.

## 3. Pre-submission review

Confirm the leader/email, team registration and contribution statement; review scientific limits and required AI disclosure. The README lists 6 districts, 29 story missions and 8 optional side operations (37 total). The demo has separate progress. No hardware execution or independent human scientific review is claimed. Retain all licences and attribution; repository-wide licensing remains unresolved because package metadata and the historical asset note differ. Do not invent a licence selection.

## 4. Files that already exist in the repository

| What | Where |
|---|---|
| README (problem, quantum approach, how to run, what next, AI assistance) | `README.md` |
| Write-up (Markdown / PDF / LaTeX source) | `submission/project_writeup.md`, `.pdf`, `.tex` (the `.tex` is pandoc-generated and **not compiled**: no TeX engine was available; the PDF was printed with headless Chromium and checked by eye) |
| Presentation (seven slides) | `submission/presentation/QTA6_presentation.pptx` and `.pdf` |
| Demo recording (silent, captioned, scripted) | `submission/demo/QTA6_demo.mp4` |
| Runnable notebook | `notebooks/qta6_scientific_demo.ipynb` (rebuild/execute: `python scripts/make_notebook.py --execute`) |
| Portable static game (no install) | `submission/release/QTA6-v1.0-static.zip` + `.sha256` |
| Screenshots / figures | `docs/screenshots/current/`, `submission/screenshots/`, `submission/figures/` |
| Claims, limits, validation | `docs/scientific_claims_register.md`, `docs/known_limitations.md`, `docs/phase5_*.md` |

The original portable archive remains historical and names its original source commit in `VERSION.txt`. Current report/presentation screenshots come from the refreshed production build; see `docs/screenshots/current/manifest.json`. Published UI commit: `0ef43099cc8ac7fba545c00ca77ff9af5db70d3b`. The prepared documentation revision is not yet committed.

## 5. Playing without Pages (for the README link and for judges)

```bash
unzip QTA6-v1.0-static.zip && cd QTA6-v1.0-static
python3 -m http.server 8080          # Windows: py -m http.server 8080
# open http://localhost:8080/        (opening index.html directly from disk does not work)
```

## 6. Checks only the team can do (the assistant cannot, and has not pretended to)

- [ ] **Every team member has an IQM Resonance account** — the rules make a submission valid *only if all members are registered*. Registration is individual and must be done before the deadline.
- [ ] Team registered (1–5 people, each person in one team only; members at least 16 years old; not resident in an excluded country — see the terms).
- [ ] The team leader's e-mail, the team name and the leader's name typed exactly as registered.
- [ ] **Review Development Team, Team Contributions and AI Assistance**: the collective design contributions and member names were supplied by the project owner; check that they match the team registration. Keep the distinction between human direction and substantial AI implementation/validation assistance — "personal work" is 15 % of the score and undisclosed AI use is a rules violation.
- [ ] Play the Quick Demo yourselves; watch the opening and listen to its music (the audio has been measured, never listened to by a person; the physicist portraits are original illustrations of real people, so check you are comfortable with them); look at it on a phone; read the write-up and the claims you will defend in front of judges.
- [ ] Decide on a licence for the public repository, if you want one.
- [ ] Do **not** use IQM hardware credits for this project unless you decide to; nothing here needs them.
- [ ] Submit the form once, before 17:00 CET on 29 November, then reopen the repository link in a private window to confirm it is public.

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

## AI assistance

An AI coding assistant contributed substantially to software implementation, procedural SVG artwork, Web Audio sound synthesis, debugging, documentation, test automation, and execution of numerical and browser-based validation. The team provided the game concept, creative direction, narrative and mission goals, UI/UX decisions, technical requirements, and project management. AI-assisted checks support reproducibility but do not constitute independent scientific peer review or establish educational effectiveness. No quantum-hardware execution is reported. Detailed attribution, evidence limits, and the historical assistance record are documented in [AI Assistance](../docs/ai_assistance.md).
