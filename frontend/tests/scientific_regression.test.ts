// Scientific regression guard for the shipped campaign data: the 37 story missions (immutable) and the Phase VI side operations added later (A5, A7, ...).
//
// WHAT THIS IS: a change detector. Every mission's scientific content (noise, resources, allowed actions, constraints, success conditions, the executed outcomes
// and reference solutions replayed by the game, unlock rules) is hashed and compared with a golden digest committed with the code. If any of it changes, even by
// one digit, this test fails and names the mission, so a scientific change can never ship by accident (for example through a re-export, a refactor or a merge).
// WHAT THIS IS NOT: a proof that the numbers are right. Correctness comes from the Python engine (Qiskit/Aer/paulice/Stim/PyMatching, tested in python/tests),
// from the engine test vectors checked in tests/engine.test.ts and tests/state.test.tsx, and from the mission validation in docs. The story text, titles and
// other presentation fields are deliberately NOT part of the digest: wording may change, science may not.
//
// Updating on purpose (after the Python engine re-exported the campaign and the change was reviewed): UPDATE_GOLDEN=1 npx vitest run tests/scientific_regression.test.ts
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const campaign = JSON.parse(readFileSync(resolve(root, "public/data/campaign.json"), "utf8"));
const goldenPath = resolve(root, "tests/golden/campaign_scientific_digests.json");

/** Deterministic JSON: object keys sorted, so the digest does not depend on key order. */
const canon = (v: unknown): string => {
  if (Array.isArray(v)) return `[${v.map(canon).join(",")}]`;
  if (v && typeof v === "object") return `{${Object.keys(v as object).sort().map((k) => `${JSON.stringify(k)}:${canon((v as Record<string, unknown>)[k])}`).join(",")}}`;
  return JSON.stringify(v);
};
const sha = (v: unknown) => createHash("sha256").update(canon(v)).digest("hex");

/** The scientific fields of a mission (everything the simulation, the scoring and the unlock chain depend on). */
const SCIENCE_FIELDS = ["id", "district", "order", "difficulty", "pillar", "kind", "noise_profile", "resources", "allowed_actions", "constraints", "success_conditions", "unlock_requires", "replay", "noise", "provenance", "ui", "outcomes", "reference", "config_public"] as const;
const missionDigest = (m: Record<string, unknown>) => sha(Object.fromEntries(SCIENCE_FIELDS.map((k) => [k, m[k] ?? null])));

/** The 37 story missions (the 29 of the original campaign plus the release-1.0 missions A8, A9, M7, M8, C9-C12, merged from mnoxu/qta6). Their digests must
 *  not change without a review; the optional Phase VI side operations are listed separately. */
export const STORY = ["A1", "A2", "A3", "A4", "A8", "A9", "D1", "D2", "D3", "D4", "D5", "D6", "M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8", "C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "C9", "C10", "C11", "C12", "O1", "O2", "O3", "O4", "N1"];
const all = campaign.missions as Record<string, unknown>[];
const digestsOf = (pick: (id: string) => boolean) => Object.fromEntries(all.filter((m) => pick(m.id as string)).map((m) => [m.id as string, missionDigest(m)]));
const current = {
  schema: campaign.schema,
  missions: digestsOf((id) => STORY.includes(id)),
  phase6_missions: digestsOf((id) => !STORY.includes(id)),
  credit_prices: sha(campaign.credit_prices),
  test_vectors: sha(campaign.test_vectors),
  state_machine: sha(campaign.state_machine),
};

if (process.env.UPDATE_GOLDEN === "1") writeFileSync(goldenPath, JSON.stringify(current, null, 2) + "\n");
const golden = JSON.parse(readFileSync(goldenPath, "utf8"));

describe("scientific regression: shipped campaign data", () => {
  it("has the 37 story missions in their order, every other mission is a recorded Phase VI side operation, and ids are unique", () => {
    const ids = all.map((m) => m.id as string);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter((i) => STORY.includes(i))).toEqual(STORY);
    expect(Object.keys(golden.missions)).toEqual(STORY);
    expect(Object.keys(golden.phase6_missions).sort()).toEqual(ids.filter((i) => !STORY.includes(i)).sort()); // nothing is counted that has no recorded digest
    for (const m of all.filter((x) => !STORY.includes(x.id as string))) expect(m.role, `${m.id} must be an optional side operation`).toBe("side_operation");
  });

  it("every mission's scientific content matches its golden digest (names the mission that changed)", () => {
    const changed = [...Object.keys(golden.missions), ...Object.keys(golden.phase6_missions)].filter((id) => (golden.missions[id] ?? golden.phase6_missions[id]) !== ((current.missions as Record<string, string>)[id] ?? (current.phase6_missions as Record<string, string>)[id]));
    expect(changed, `scientific content changed in: ${changed.join(", ")}. If this is intended and reviewed, regenerate with UPDATE_GOLDEN=1.`).toEqual([]);
  });

  it("credit prices, engine test vectors and the state machine are unchanged", () => {
    expect(current.credit_prices).toBe(golden.credit_prices);
    expect(current.test_vectors).toBe(golden.test_vectors);
    expect(current.state_machine).toBe(golden.state_machine);
    expect(current.schema).toBe(golden.schema);
  });

  it("structure: no original mission requires a side operation (saves and the unlock chain stay valid), and the unlock chain ends in the final mission N1", () => {
    const ms = campaign.missions as { id: string; role?: string; unlock_requires?: string[] }[];
    const ids = new Set(ms.map((m) => m.id));
    const side = new Set(ms.filter((m) => m.role === "side_operation").map((m) => m.id));
    for (const m of ms) for (const r of m.unlock_requires ?? []) expect(side.has(r), `${m.id} requires the optional side operation ${r}`).toBe(false);
    for (const m of ms) for (const r of m.unlock_requires ?? []) expect(ids.has(r), `${m.id} requires unknown mission ${r}`).toBe(true);
    const n1 = ms.find((m) => m.id === "N1")!;
    expect((n1.unlock_requires ?? []).length).toBeGreaterThan(0);
    // acyclic: repeatedly peel missions whose requirements are all peeled
    const peeled = new Set<string>();
    for (let guard = 0; guard < 100 && peeled.size < ms.length; guard++) for (const m of ms) if (!peeled.has(m.id) && (m.unlock_requires ?? []).every((r) => peeled.has(r))) peeled.add(m.id);
    expect(peeled.size).toBe(ms.length);
  });

  it("structure: every mission carries real scientific content (nothing is a placeholder)", () => {
    // experiment, detection, mitigation, optimisation and integrated missions replay executed outcomes; diagnosis and decoding missions carry the lattice /
    // circuit instance in `ui` and the exact reference solution in `reference` (checked by the game's own validators). Either way something substantive must exist.
    for (const m of campaign.missions as Record<string, unknown>[]) {
      const outcomes = Object.keys((m.outcomes ?? {}) as object).length, ref = canon(m.reference ?? null).length, ui = canon(m.ui ?? null).length;
      expect(outcomes > 0 || (ref > 50 && ui > 500), `${m.id}: no outcomes and no reference+instance`).toBe(true);
      expect((m.success_conditions as unknown[]).length, `${m.id} success_conditions`).toBeGreaterThan(0);
      expect(m.noise, `${m.id} noise`).toBeTruthy();
    }
  });
});
