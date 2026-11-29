# Scientific regression for the 29 missions

**What exists (built, running in CI and in the Pages gate), updated for Phase VI:** the 29 **original** missions have their own immutable digests (`missions`), later missions are recorded separately (`phase6_missions`: A5, A7, D7, D12, M11, M12, O5, O7); a test fails if an original mission's digest differs, if a later mission has no recorded digest, or if **any** mission requires a side operation (side operations depend only on story missions). When the six latest missions were added, the digests of the 29 originals and of A5/A7 were verified byte-identical before and after regenerating the golden file (only six keys were added). `frontend/tests/scientific_regression.test.ts` with the committed golden file `frontend/tests/golden/campaign_scientific_digests.json`.

* For each of the 29 missions it hashes (SHA-256 of a canonical, key-sorted JSON) the **scientific fields only**: `id, district, order, difficulty, pillar, kind, noise_profile, resources, allowed_actions, constraints, success_conditions, unlock_requires, replay, noise, provenance, ui, outcomes, reference, config_public`. Story text, titles and learning-objective wording are deliberately **not** included: wording may change, science may not.
* It also hashes the credit prices, the engine test vectors and the state machine, and checks the structure: exactly 29 unique IDs, every prerequisite exists, the unlock graph is acyclic, N1 requires other missions, and every mission carries real content (executed outcomes, or a reference solution with its instance).
* On a difference it **fails and names the mission(s)**. A deliberate change is made by re-exporting from the Python engine, reviewing it, and regenerating the golden file with `UPDATE_GOLDEN=1 npx vitest run tests/scientific_regression.test.ts` in the same commit as the reason for the change.

## What this is not

It is a **change detector, not a proof of correctness**. The numbers are right because the Python engines produced them and their tests pass (`docs/scientific_validation.md`, `pytest`), because the TypeScript rules reproduce the Python conformance vectors (`tests/engine.test.ts`, `tests/state.test.tsx`), and because the browser audit plays all 29 missions to completion in three engines (`e2e/campaign.cjs`, `e2e/n1_paths.cjs`). The digest guard only ensures that none of that content changes silently afterwards.

## Not covered yet

* Per-mission **expected-solution** tests in TypeScript beyond what the playthrough and conformance tests already do; the existing audits do verify that each mission can be completed and the final mission has verified winning and losing paths.
* The 23 proposed missions that are not built. Each would add its digest in the commit that adds it (`new_mission_validation.md`, step 8).
