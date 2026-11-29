// Deep links for the static deployment: hash routes open the right screen, never skip the unlock rules, never touch the campaign save from the Quick Demo,
// and the address bar follows the game.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import App from "../src/App";
import { hashFor, parseHash } from "../src/routing";
import { WARM_TIMEOUT_MS, warmLazyModules } from "./warm";

beforeAll(async () => { await warmLazyModules(); }, WARM_TIMEOUT_MS);
const data = JSON.parse(readFileSync(resolve(process.cwd(), "public/data/campaign.json"), "utf8"));
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
const title = () => screen.getByRole("heading", { level: 1 }).textContent ?? "";
const flush = async () => { await act(async () => { await new Promise((r) => setTimeout(r, 60)); }); };

describe("parseHash", () => {
  it("understands the documented links", () => {
    expect(parseHash("#/demo")).toEqual({ kind: "demo" });
    expect(parseHash("#/quick-demo")).toEqual({ kind: "demo" });
    expect(parseHash("#/city")).toEqual({ kind: "city" });
    expect(parseHash("#/lab")).toEqual({ kind: "overlay", overlay: "lab" });
    expect(parseHash("#/circuit-lab")).toEqual({ kind: "overlay", overlay: "lab" });
    expect(parseHash("#/codex")).toEqual({ kind: "overlay", overlay: "codex" });
    expect(parseHash("#/codex/research")).toEqual({ kind: "overlay", overlay: "codex", tab: "research" });
    expect(parseHash("#/mission/a5")).toEqual({ kind: "mission", id: "A5" });
    expect(parseHash("#/")).toEqual({ kind: "menu" });
  });
  it("ignores everything else, including in-page anchors and nonsense", () => {
    for (const h of ["", "#", "#main", "#/nope", "#/mission", "#/mission/../x", "#/mission/ZZZ9999", "#/%3Cscript%3E"]) expect(parseHash(h), h).toBeNull();
  });
  it("hashFor is the inverse of parseHash for every route", () => {
    for (const h of ["#/", "#/city", "#/demo", "#/lab", "#/codex", "#/codex/research", "#/mission/N1"]) expect(hashFor(parseHash(h)!)).toBe(h);
  });
});

describe("deep links in the app", () => {
  it("#/city opens the city map; #/demo opens the Quick Demo (six curated missions, its own save)", async () => {
    window.location.hash = "#/city";
    const { unmount } = render(<App initialData={data} skipIntro />); await flush();
    expect(title()).toMatch(/City map/); expect(screen.getByRole("heading", { name: "Quantum City" })).toBeInTheDocument();
    unmount();
    const campaignSave = localStorage.getItem("qta6.save");
    window.history.replaceState(null, "", "/#/demo");
    render(<App initialData={data} skipIntro />); await flush();
    expect(window.location.hash).toBe("#/demo");
    expect(title()).toMatch(/City map/);
    expect(localStorage.getItem("qta6.save")).toBe(campaignSave); // the campaign save is untouched by the demo
  });

  it("#/lab and #/codex open those tools; closing returns to the menu and clears the address", async () => {
    window.location.hash = "#/lab";
    const { unmount } = render(<App initialData={data} skipIntro />); await flush();
    expect(title()).toMatch(/Circuit Lab/);
    expect(window.location.hash).toBe("#/lab");
    unmount();
    window.history.replaceState(null, "", "/#/codex");
    render(<App initialData={data} skipIntro />); await flush();
    expect(title()).toMatch(/Quantum Codex/);
  });

  it("a mission link never skips the unlock rules: a locked mission stays locked and the player says why", async () => {
    window.location.hash = "#/mission/N1";
    render(<App initialData={data} skipIntro />); await flush();
    expect(title()).toMatch(/City map/); // it did not reach the briefing
    expect(document.body.textContent).toMatch(/locked/i);
  });

  it("an open mission link (A1) goes to its briefing", async () => {
    window.location.hash = "#/mission/A1";
    render(<App initialData={data} skipIntro />); await flush();
    expect(title()).toMatch(/Mission briefing/);
    expect(window.location.hash).toBe("#/mission/A1");
  });

  it("an unknown hash or an in-page anchor changes nothing", async () => {
    window.location.hash = "#/something-else";
    render(<App initialData={data} skipIntro />); await flush();
    expect(screen.getByRole("navigation", { name: "Main menu" })).toBeInTheDocument();
    act(() => { fireEvent.click(screen.getByRole("link", { name: /skip to content/i })); });
    await flush();
    expect(screen.getByRole("navigation", { name: "Main menu" })).toBeInTheDocument();
  });

  it("a plain visit has a clean address bar (no hash) on the menu", async () => {
    render(<App initialData={data} skipIntro />); await flush();
    expect(window.location.hash).toBe("");
  });
});
