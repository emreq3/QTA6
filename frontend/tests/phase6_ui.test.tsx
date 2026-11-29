// Phase VI interface slices: player profile, Challenge Mode (local records) and Q-PHONE.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import App from "../src/App";
import { SAVE_KEY, emptyProgress } from "../src/engine";
import { buildMessages } from "../src/content/messages";
import { AVATARS, DEFAULT_NAME, PROFILE_KEY, loadProfile, resetProfileCache, sanitizeName } from "../src/profile";
import { WARM_TIMEOUT_MS, warmLazyModules } from "./warm";

beforeAll(async () => { await warmLazyModules(); }, WARM_TIMEOUT_MS);
const data = JSON.parse(readFileSync(resolve(process.cwd(), "public/data/campaign.json"), "utf8"));
const save = (ids: string[]) => ({ ...emptyProgress(), completed: Object.fromEntries(ids.map((id) => [id, { best_score: 80, attempts: 1 }])) });
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); window.history.replaceState(null, "", "/"); resetProfileCache(); });

describe("player profile", () => {
  it("defaults to Alex Morgan, sanitises names and survives a corrupt entry", () => {
    expect(loadProfile()).toEqual({ name: DEFAULT_NAME, avatar: AVATARS[0].id });
    expect(sanitizeName("  <script>alert(1)</script>  ")).toBe("scriptalert1script");
    expect(sanitizeName("   ")).toBe(DEFAULT_NAME);
    expect(sanitizeName("a".repeat(50))).toHaveLength(20);
    expect(sanitizeName("Zoë O'Neil-Çelik")).toBe("Zoë O'Neil-Çelik");
    localStorage.setItem(PROFILE_KEY, "{broken");
    expect(loadProfile().name).toBe(DEFAULT_NAME);
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: "Ada", avatar: "no-such-avatar" }));
    expect(loadProfile()).toEqual({ name: "Ada", avatar: AVATARS[0].id });
  });
  it("starting a new game with a name and avatar changes nothing in the save, the scores or the stars", () => {
    render(<App initialData={data} skipIntro />);
    fireEvent.click(screen.getByRole("button", { name: /^New Game$/ }));
    const dlg = screen.getByRole("dialog", { name: /Create your engineer/ });
    fireEvent.change(within(dlg).getByLabelText("Engineer name"), { target: { value: "Mira" } });
    fireEvent.click(within(dlg).getByRole("radio", { name: /Orchid/ }));
    fireEvent.click(within(dlg).getByRole("button", { name: "Start" }));
    expect(JSON.parse(localStorage.getItem(PROFILE_KEY)!)).toEqual({ name: "Mira", avatar: "orchid" });
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY)!);
    expect(saved).toEqual(emptyProgress()); // the profile lives in its own key and is never part of the save
  });
});

describe("main menu", () => {
  it("offers the original entries plus Crisis Mode, Continue Game first when a save exists, and Quick Demo is prominent", () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save(["A1"])));
    render(<App initialData={data} skipIntro />);
    const nav = screen.getByRole("navigation", { name: "Main menu" });
    const names = within(nav).getAllByRole("button").map((b) => (b.textContent ?? "").replace(/\s+/g, " ").trim());
    expect(names[0]).toMatch(/^Continue Game/);
    for (const n of ["New Game", "Quick Demo", "City Map", "Circuit Lab", "Crisis Mode", "Challenge Mode", "Scientific Sandbox", "Quantum Codex", "Settings", "Credits"]) expect(names.some((x) => x.startsWith(n)), n).toBe(true);
    expect(names).toHaveLength(11);
  });
});

describe("Challenge Mode", () => {
  it("opens from the menu and #/challenge, says records are local, lists what is and is not built, and links to the circuit puzzles", async () => {
    render(<App initialData={data} skipIntro />);
    fireEvent.click(screen.getByRole("button", { name: /Challenge Mode/ }));
    expect(await screen.findByRole("heading", { name: "Challenge Mode", level: 2 })).toBeInTheDocument();
    expect(screen.getByText(/local to this browser/)).toBeInTheDocument();
    expect(screen.getByText(/no global leaderboard/)).toBeInTheDocument();
    expect(screen.getAllByText(/not built yet/).length).toBe(5);
    expect(screen.getByRole("button", { name: /Open the Circuit Lab puzzles/ })).toBeInTheDocument();
  });
  it("shows the player's stored Circuit Lab stars", async () => {
    localStorage.setItem("qta6.lab", JSON.stringify({ flip: 3, bell: 2 }));
    render(<App initialData={data} skipIntro />);
    fireEvent.click(screen.getByRole("button", { name: /Challenge Mode/ }));
    expect(await screen.findByText(/5 \/ 21/)).toBeInTheDocument();
  });
});

describe("Q-PHONE messages and panel", () => {
  it("messages are derived from the save: Q-OS greets by name, unlocked districts introduce their contact, results come from the mission speaker, locked districts stay silent", () => {
    const fresh = buildMessages(data, emptyProgress(), "Mira");
    expect(fresh[0]).toMatchObject({ from: "qos" }); expect(fresh[0].text).toContain("Mira");
    expect(fresh.some((m) => m.id === "district-neon_labs")).toBe(false); // Neon Heights is still locked
    const later = buildMessages(data, save(["A1", "A2", "A3", "A4", "D1"]), "Mira");
    expect(later.some((m) => m.id === "district-neon_labs" && m.from === "vega")).toBe(true);
    expect(later.some((m) => m.id === "result-D1")).toBe(true);
    expect(later.some((m) => m.id === "district-circuit_harbor")).toBe(false);
    expect(buildMessages(data, save(data.missions.map((m: { id: string }) => m.id)), "Mira").some((m) => m.id === "final")).toBe(true);
  });

  it("opens from the header, lists apps, shows contacts, city status and the research log, and the Q-Wallet says City Tokens are not built", () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save(["A1", "A2"])));
    render(<App initialData={data} skipIntro />);
    fireEvent.click(screen.getByRole("button", { name: "Open Q-PHONE" }));
    const phone = screen.getByRole("complementary", { name: "Q-PHONE" });
    const apps = within(phone).getAllByRole("button").map((b) => b.textContent);
    for (const a of ["Messages", "Missions", "City Map", "Q-Wallet", "Quantum Codex", "Contacts", "City Status", "Research Log"]) expect(apps.some((x) => x?.includes(a)), a).toBe(true);
    fireEvent.click(within(phone).getByRole("button", { name: /Contacts/ }));
    expect(within(phone).getByText("Dr. Elena Vega")).toBeInTheDocument();
    expect(within(phone).getByText("Q-OS")).toBeInTheDocument();
    fireEvent.click(within(phone).getByRole("button", { name: /← Apps/ })); fireEvent.click(within(phone).getByRole("button", { name: /City Status/ }));
    expect(within(phone).getByText(/Ocean District/)).toBeInTheDocument();
    fireEvent.click(within(phone).getByRole("button", { name: /← Apps/ })); fireEvent.click(within(phone).getByRole("button", { name: /Research Log/ }));
    expect(within(phone).getByText(/A1 · The First Qubit/)).toBeInTheDocument();
    fireEvent.click(within(phone).getByRole("button", { name: /← Apps/ })); fireEvent.click(within(phone).getByRole("button", { name: /Q-Wallet/ }));
    expect(within(phone).getByText(/not built yet/)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("complementary", { name: "Q-PHONE" })).not.toBeInTheDocument();
  });

  it("messages never show raw LaTeX: a result line that contains $Z$ is typeset", async () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save(["A1", "A2"])));
    render(<App initialData={data} skipIntro />);
    fireEvent.click(screen.getByRole("button", { name: "Open Q-PHONE" }));
    const phone = screen.getByRole("complementary", { name: "Q-PHONE" });
    fireEvent.click(within(phone).getByRole("button", { name: /^Messages/ }));
    expect(within(phone).getByText(/A2 The Invisible Phase/)).toBeInTheDocument();
    await waitFor(() => expect(phone.querySelector(".katex")).not.toBeNull());
    expect(phone.textContent).not.toMatch(/\$/);
  });

  it("Missions lists what is available and opens its briefing; side operations are labelled", () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save(["A1", "A2", "A3", "A4"])));
    render(<App initialData={data} skipIntro />);
    fireEvent.click(screen.getByRole("button", { name: "Open Q-PHONE" }));
    const phone = screen.getByRole("complementary", { name: "Q-PHONE" });
    fireEvent.click(within(phone).getByRole("button", { name: /^Missions/ }));
    expect(within(phone).getByText(/A5 · Spin the Sphere/)).toBeInTheDocument();
    expect(within(phone).getAllByText("side operation").length).toBeGreaterThan(0);
    fireEvent.click(within(phone).getAllByRole("button", { name: "Open briefing" })[0]);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/Mission briefing/);
  });
});
