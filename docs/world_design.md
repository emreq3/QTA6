# World design — Quantum City 2046 (the district names are applied in the game; the isometric map and per-district art are not built)

**Fiction, stated in the game and here:** Quantum City 2046 is invented. No contemporary quantum computer runs a city; the noise models are synthetic; every number the player sees comes from a simulation by the project's engines. The city is original and is not based on any real city, game or franchise.

## Districts and what they teach

| Phase VI name (planned) | Shown in the game today | Pillar | Missions today | Proposed additions |
|---|---|---|---|---|
| Ocean District | Quantum Academy | measurement, statistics, simple codes | A1–A4 | A5–A8 |
| Neon Heights | Neon Labs | detection (checks, post-selection) | D1–D6 | D7–D12 |
| Sunset Keys | Sunset Bay | mitigation | M1–M6 | M7–M12 |
| Crystal Heights | Quantum Core | correction (repetition, surface codes) | C1–C8 | C9–C14 |
| Circuit Harbor | Circuit Harbor | optimisation under limits | O1–O4 | O5–O10 |
| Nexus Downtown | Nexus Central | integration | N1 | N2–N4 (optional preparation) |

**Applied:** the names above are what the game, the data (`campaign.json`, `src/qta6/game/missions.py`), the map and the tests now show. The IDs, the `district` keys in the data and the saves stay `academy`, `neon_labs`, `sunset_bay`, `quantum_core`, `circuit_harbor`, `nexus_central`, so no save is affected. The main menu has an animated panorama of the city (`src/art/panorama.tsx`): ocean, beach, palms, Art Deco blocks, research towers, a bridge, clouds, a slowly shifting sunset and the NEXUS-1 tower with its beacon; all motion stops under reduced motion.

## Principles

1. The city is a map of what the player has fixed: restoration is derived from real results (`city_restoration_system.md`), never from time spent.
2. Every landmark is a lesson (a lighthouse that measures, a sentinel tower, a calibration pier, a crystal vault, a freight harbour that is a budget, a central grid).
3. Art stays original and procedural (SVG), in the Vice City Classic palette; no third-party art.
4. The accessible 2D map stays as the fallback for the isometric one.
