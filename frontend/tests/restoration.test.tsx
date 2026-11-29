// City restoration: derived from the save, deterministic, bounded, and shown on the map.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import App from "../src/App";
import { SAVE_KEY, emptyProgress, type Progress } from "../src/engine";
import { STATUS_AT, cityRestoration, districtRestoration, missionPoints } from "../src/restoration";
import { WARM_TIMEOUT_MS, warmLazyModules } from "./warm";

beforeAll(async () => { await warmLazyModules(); }, WARM_TIMEOUT_MS);
const data = JSON.parse(readFileSync(resolve(process.cwd(), "public/data/campaign.json"), "utf8"));
const save = (completed: Progress["completed"]): Progress => ({ ...emptyProgress(), completed });
const all = (axes: number) => save(Object.fromEntries(data.missions.map((m: { id: string }) => [m.id, { best_score: 80, attempts: 1, axes }])));

describe("restoration arithmetic", () => {
  it("an empty save is 0 % and Critical, in every district and in the city", () => {
    const p = emptyProgress();
    expect(cityRestoration(data, p)).toMatchObject({ done: 0, total: 45, percent: 0, status: "Critical" });
    for (const d of data.districts) expect(districtRestoration(data, p, d.id)).toMatchObject({ percent: 0, status: "Critical" });
  });
  it("a mission is worth 70 points for solving it and 10 per star; an unsolved one is worth nothing", () => {
    const p = save({ A1: { best_score: 50, attempts: 1 }, A2: { best_score: 90, attempts: 2, axes: 7 } });
    expect(missionPoints(p, "A1")).toBe(80); // only the accuracy star
    expect(missionPoints(p, "A2")).toBe(100);
    expect(missionPoints(p, "A3")).toBe(0);
  });
  it("a district is the mean of its missions; status follows the thresholds and Restored needs every mission solved", () => {
    const academy = data.missions.filter((m: { district: string }) => m.district === "academy").map((m: { id: string }) => m.id);
    expect(academy).toHaveLength(8); // A1-A4, the side operations A5 and A7, and A8-A9
    const one = save({ [academy[0]]: { best_score: 1, attempts: 1 } });
    expect(districtRestoration(data, one, "academy")).toMatchObject({ done: 1, total: 8, percent: 10, status: "Critical" }); // 80/8
    const three = save(Object.fromEntries(academy.slice(0, 3).map((id: string) => [id, { best_score: 1, attempts: 1 }])));
    expect(districtRestoration(data, three, "academy")).toMatchObject({ percent: 30, status: "Stabilizing" }); // 240/8
    const five = save(Object.fromEntries(academy.slice(0, 5).map((id: string) => [id, { best_score: 1, attempts: 1, axes: 7 }])));
    expect(districtRestoration(data, five, "academy")).toMatchObject({ percent: 63, status: "Recovery" }); // 500/8
    const all6 = save(Object.fromEntries(academy.map((id: string) => [id, { best_score: 1, attempts: 1 }])));
    expect(districtRestoration(data, all6, "academy")).toMatchObject({ done: 8, percent: 80, status: "Restored" });
    expect(STATUS_AT.stabilizing).toBeLessThan(STATUS_AT.recovery);
  });
  it("all 45 missions at three stars is 100 % Restored; with one star each it is 80 %; nothing exceeds 100", () => {
    expect(cityRestoration(data, all(7))).toMatchObject({ percent: 100, status: "Restored", stars: 135, maxStars: 135 });
    expect(cityRestoration(data, all(1))).toMatchObject({ percent: 80, status: "Restored", stars: 45 });
  });
  it("it cannot be farmed: the same save always gives the same number, replays cannot push a mission past three stars", () => {
    const p = all(7);
    expect(cityRestoration(data, p)).toEqual(cityRestoration(data, JSON.parse(JSON.stringify(p))));
    const replayed: Progress = { ...p, completed: { ...p.completed, A1: { ...p.completed.A1, attempts: 999, axes: 15 } } }; // an out-of-range mask
    expect(missionPoints(replayed, "A1")).toBeLessThanOrEqual(100);
  });
});

describe("restoration on the map", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); window.history.replaceState(null, "", "/#/city"); });
  it("shows the city percentage and each district's status, and not in the Quick Demo", async () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save({ A1: { best_score: 50, attempts: 1 }, A2: { best_score: 60, attempts: 1, axes: 7 } })));
    render(<App initialData={data} skipIntro />);
    const chip = await screen.findByText(/City restoration/);
    expect(chip).toHaveTextContent("City restoration 4 % · Critical"); // (80 + 100) / 45 = 4
    expect(within(screen.getByRole("tablist", { name: "Districts" })).getByRole("tab", { name: /Ocean District/ })).toHaveTextContent("23 % Critical");
  });
  it("is absent from the Quick Demo hub", async () => {
    window.history.replaceState(null, "", "/#/demo");
    render(<App initialData={data} skipIntro />);
    await screen.findByRole("heading", { name: /Quick Demo|Demo/i });
    expect(screen.queryByText(/City restoration/)).not.toBeInTheDocument();
  });
});
