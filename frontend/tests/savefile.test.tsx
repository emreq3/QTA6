// Save export/import and the Share Game screen.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { SAVE_KEY, SAVE_SCHEMA, emptyProgress, type Progress } from "../src/engine";
import { GAME_URL } from "../src/config";
import { MAX_SAVE_FILE_BYTES, SAVE_EXPORT_FORMAT, applySave, buildSaveFile, describeSave, parseSaveFile, saveFileName } from "../src/saveFile";
import { WARM_TIMEOUT_MS, warmLazyModules } from "./warm";

beforeAll(async () => { await warmLazyModules(); }, WARM_TIMEOUT_MS);
const data = JSON.parse(readFileSync(resolve(process.cwd(), "public/data/campaign.json"), "utf8"));
const prog = (completed: Progress["completed"]): Progress => ({ ...emptyProgress(), completed });
const A = prog({ A1: { best_score: 90, attempts: 2, axes: 7 }, A2: { best_score: 70, attempts: 1 } });
const B = prog({ A1: { best_score: 95, attempts: 1, axes: 1 }, A3: { best_score: 60, attempts: 4, challenge: true } });

describe("save file format", () => {
  it("round-trips a campaign and a demo save exactly", () => {
    const text = buildSaveFile(A, B, new Date("2026-11-29T10:00:00Z"));
    const raw = JSON.parse(text);
    expect(raw.format).toBe(SAVE_EXPORT_FORMAT); expect(raw.exported_at).toBe("2026-11-29T10:00:00.000Z");
    const p = parseSaveFile(text);
    expect(p.campaign).toEqual(A); expect(p.demo).toEqual(B);
    expect(saveFileName(new Date("2026-11-29T10:00:00Z"))).toBe("qta6-save-2026-11-29.json");
  });
  it("accepts a bare save as the browser stores it", () => {
    expect(parseSaveFile(JSON.stringify(A)).campaign).toEqual(A);
  });
  it("migrates the previous schema version through the same validator", () => {
    const legacy = { schema: "qta6.save/1", completed: { A1: { best_score: 50, attempts: 1 } }, difficulty: "advanced", tutorial_done: true };
    const p = parseSaveFile(JSON.stringify(legacy)).campaign!;
    expect(p.schema).toBe(SAVE_SCHEMA); expect(p.completed.A1.best_score).toBe(50); expect(p.difficulty).toBe("advanced");
  });
  it("rejects everything that is not a save, with a plain reason and without loading anything", () => {
    expect(() => parseSaveFile("not json")).toThrow(/not valid JSON/);
    expect(() => parseSaveFile("[1,2]")).toThrow(/does not contain a QTA6 save/);
    expect(() => parseSaveFile("{}")).toThrow(/unknown format/);
    expect(() => parseSaveFile(JSON.stringify({ schema: "qta6.save/99", completed: {} }))).toThrow(/cannot read/);
    expect(() => parseSaveFile(JSON.stringify({ format: SAVE_EXPORT_FORMAT, campaign: { schema: SAVE_SCHEMA, completed: { "../x": { best_score: 1, attempts: 1 } } } }))).toThrow(/damaged/);
    expect(() => parseSaveFile(JSON.stringify({ format: SAVE_EXPORT_FORMAT }))).toThrow();
    expect(() => parseSaveFile(" ".repeat(MAX_SAVE_FILE_BYTES + 1))).toThrow(/too large/);
  });
  it("drops unknown fields: a file can only ever carry mission ids, scores, attempts and flags", () => {
    const evil = { format: SAVE_EXPORT_FORMAT, campaign: { schema: SAVE_SCHEMA, completed: { A1: { best_score: 5, attempts: 1, script: "alert(1)" } }, __proto__: { x: 1 }, settings: { muted: false } } };
    const p = parseSaveFile(JSON.stringify(evil)).campaign!;
    expect(JSON.stringify(p)).not.toMatch(/alert|settings|__proto__/);
  });
  it("merge keeps the best of both, replace makes the file the save", () => {
    const m = applySave(A, B, "merge");
    expect(m.completed.A1).toEqual({ best_score: 95, attempts: 2, axes: 7 }); // best score of both, all three stars kept
    expect(Object.keys(m.completed).sort()).toEqual(["A1", "A2", "A3"]);
    const r = applySave(A, B, "replace");
    expect(Object.keys(r.completed).sort()).toEqual(["A1", "A3"]);
    expect(describeSave(m)).toEqual({ missions: 3, stars: 3 + 1 + 1 });
  });
});

describe("Settings: download and load a save file", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); window.history.replaceState(null, "", "/#/settings"); });
  const settings = async () => { render(<App initialData={data} skipIntro />); await screen.findByRole("button", { name: /Download my save/ }); };

  it("downloads a JSON file of the current progress", async () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(A));
    let blob: Blob | null = null;
    const create = vi.fn((b: Blob) => { blob = b; return "blob:test"; });
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    await settings();
    fireEvent.click(screen.getByRole("button", { name: /Download my save/ }));
    expect(click).toHaveBeenCalled();
    const text = await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsText(blob!); });
    expect(parseSaveFile(text).campaign!.completed.A1.best_score).toBe(90);
    expect(screen.getAllByRole("status", { name: "", hidden: false }).length).toBeGreaterThan(0);
    click.mockRestore();
  });

  it("loads a save file: a preview with the numbers, merge by default, then the progress is really there and persisted", async () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(prog({ A1: { best_score: 50, attempts: 1 } })));
    await settings();
    const file = new File([buildSaveFile(A, B)], "mine.json", { type: "application/json" });
    await act(async () => { fireEvent.change(screen.getByLabelText("Choose a QTA6 save file"), { target: { files: [file] } }); });
    const dlg = await screen.findByRole("dialog", { name: /Load this save file/ });
    expect(dlg).toHaveTextContent("2 completed missions");
    expect((within(dlg).getByRole("radio", { name: /Merge/ }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(within(dlg).getByRole("button", { name: "Load save" }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem(SAVE_KEY)!).completed.A2.best_score).toBe(70));
    expect(JSON.parse(localStorage.getItem(SAVE_KEY)!).completed.A1.best_score).toBe(90); // the better of 50 and 90
    expect(JSON.parse(localStorage.getItem("qta6.demo.save")!).completed.A3.challenge).toBe(true);
    expect(screen.getByText(/Save loaded/)).toBeInTheDocument();
  });

  it("replace makes the file the save", async () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(prog({ D1: { best_score: 80, attempts: 1 } })));
    await settings();
    await act(async () => { fireEvent.change(screen.getByLabelText("Choose a QTA6 save file"), { target: { files: [new File([JSON.stringify(A)], "a.json")] } }); });
    const dlg = await screen.findByRole("dialog", { name: /Load this save file/ });
    fireEvent.click(within(dlg).getByRole("radio", { name: /Replace/ }));
    fireEvent.click(within(dlg).getByRole("button", { name: "Load save" }));
    await waitFor(() => expect(Object.keys(JSON.parse(localStorage.getItem(SAVE_KEY)!).completed).sort()).toEqual(["A1", "A2"]));
  });

  it("an invalid file loads nothing and says why; cancelling the dialog changes nothing", async () => {
    const before = JSON.stringify(prog({ A1: { best_score: 50, attempts: 1 } }));
    localStorage.setItem(SAVE_KEY, before);
    await settings();
    await act(async () => { fireEvent.change(screen.getByLabelText("Choose a QTA6 save file"), { target: { files: [new File(["this is not a save"], "x.json")] } }); });
    expect(await screen.findByText(/not valid JSON/)).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: /Load this save file/ })).not.toBeInTheDocument();
    await act(async () => { fireEvent.change(screen.getByLabelText("Choose a QTA6 save file"), { target: { files: [new File([JSON.stringify(A)], "a.json")] } }); });
    fireEvent.click(within(await screen.findByRole("dialog", { name: /Load this save file/ })).getByRole("button", { name: /Cancel/ }));
    expect(localStorage.getItem(SAVE_KEY)).toBe(before);
  });
});

describe("Share Game", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); window.history.replaceState(null, "", "/#/share"); });
  it("opens from #/share, shows the public link and the Quick Demo link, both QR codes, and copies on request", async () => {
    const write = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: write } });
    render(<App initialData={data} skipIntro />);
    await screen.findByRole("heading", { name: "Share Game" });
    expect((screen.getByLabelText("Game") as HTMLInputElement).value).toBe(GAME_URL);
    expect((screen.getByLabelText("Quick Demo") as HTMLInputElement).value).toBe(`${GAME_URL}#/demo`);
    expect(screen.getAllByRole("img").some((i) => /QR code that opens the game at https:\/\/emreq3\.github\.io\/QTA6\//.test(i.getAttribute("alt") ?? ""))).toBe(true);
    fireEvent.click(screen.getAllByRole("button", { name: /Copy link/ })[0]);
    await waitFor(() => expect(write).toHaveBeenCalledWith(GAME_URL));
    expect(await screen.findByText(/Game link copied/)).toBeInTheDocument();
  });
  it("the main menu has a Share Game entry", async () => {
    window.history.replaceState(null, "", "/");
    render(<App initialData={data} skipIntro />);
    fireEvent.click(await screen.findByRole("button", { name: "Share Game" }));
    expect(await screen.findByRole("heading", { name: "Share Game" })).toBeInTheDocument();
  });
});
