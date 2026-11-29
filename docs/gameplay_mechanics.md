# Gameplay mechanics (what exists, and what the Phase VI brief adds)

## Mission loop that exists

Briefing (operation code name, objective, story beat, play style) → strategy and budget → run (results come from the exported engine data, or exact in-browser checks for decoding, diagnosis and the Circuit Lab) → scientific analysis (live histogram with intervals, Bloch sphere, processor strip, Advanced Scientific Details) → result (pass/fail with the scientific reason; three stars, Quantum XP, badges, restoration, newly opened wings) → back to the map. Replay is always possible; the Quick Demo path is separate.

## The six play styles and where they live

| Brief's mini-game | Today (play style shown in the game, from `miniGame()` in `src/content/crisis.ts`) |
|---|---|
| Quantum Scanner | *Qubit Measurement Challenge* — A1, A3 (measure, narrow the interval); A2 and O2 are *Decoherence Control Room* (find the dephasing, re-tune for drift) |
| Error Detective | *Error Hunter* — A4, C1 (read the syndrome, fix the qubit) and D3 (locate the fault from the alarm) |
| Signal Rescue | *Error Mitigation Challenge* — M1–M6 (calibrate, extrapolate, budget shots) |
| Grid Defense | *Surface Code Defense* — C2–C8 (decode the lattice, protect the logical qubit) |
| Quantum Tycoon | *Resource Command* — O1, O3, O4 (plan under qubit, shot and credit limits) |
| Quantum Command Center | *Final Boss: Quantum Meltdown* — N1 (diagnose, detect, mitigate, correct, verify) |
| (no counterpart in the brief) | *Quantum Circuit Puzzle* — D1, D2, D4–D6 (place the sentinel checks, drag-and-drop) |

These are real, playable workspaces with the real mechanics. What is **not** built is the Phase VI presentation (named arcade shells, a common 60–75 % play area standard, Q-PHONE interruptions) and any mechanic that does not exist yet.

## The 10-stage flow of the brief

Briefing → strategy → configuration → run → live feedback → analysis → decision → result → reward → map. Stages exist in the state machine as `mission_briefing`, `strategy_configuration`, `resource_allocation`, `experiment_execution`, `scientific_analysis`, `replay`, `mission_success` / `mission_failure`, `district_selection`; the brief's cinematic stage transitions are not built. N1's six-stage redesign (Diagnose, Detect, Mitigate, Correct, Allocate, Verify) is not built either; N1 keeps its existing multi-step review flow and data, which are protected by the digest guard.

## Three layers of information

1. **Play layer:** plain-language story and goal. 2. **Science layer:** the quantities and intervals the player acts on. 3. **Advanced Scientific Details:** formulas (KaTeX), method names, caveats. This exists today; the rule that the player never needs layer 3 to win stays.
